"""Render selected teaching cues with the existing Piper voices, offline.

Run with the approved phoneme script and an empty output directory. Review
the candidates before packing. Model files are external, never distributed.
"""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf

MODELS = {
    "de": ("de_DE-kerstin-medium", "c56d70475fb99248a20e60dafbcd107475e60d7e01deec18ba65201d288d015d",
           "cf620f4fa16400f7e49d16b08fda3979d50f12d245870c0657e3b2e7ebf05081"),
    "en": ("en_US-ljspeech-high", "5d4f08ba6a2a48c44592eed3ce56bf85e9de3dd4e20df90541ae68a8310c029a",
           "7e1f4634af596d83cca997fb7a931ba80b70f8a316a2655ee69c55365e0ace14"),
}
RATE = 22050

def load_voice(directory, lang):
    from piper_tts import PiperVoice, PiperConfig
    import onnxruntime as ort
    name, model_hash, config_hash = MODELS[lang]
    model = directory / (name + ".onnx")
    config = directory / (name + ".onnx.json")
    for path, sha in [(model, model_hash), (config, config_hash)]:
        if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
            raise ValueError("Check model version " + str(path))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    options.inter_op_num_threads = 1
    ort.set_seed(442)
    return PiperVoice(config=PiperConfig.from_dict(json.loads(config.read_bytes())),
                      session=ort.InferenceSession(str(model), sess_options=options,
                                                  providers=["CPUExecutionProvider"]))

def measure(samples):
    frame = round(RATE * .01)
    power = np.add.reduceat(samples*samples, np.arange(0,len(samples),frame))/frame
    voice = np.flatnonzero(power > 1e-5)
    if not len(voice) or not np.isfinite(samples).all():
        raise ValueError("No signal")
    return int(voice[0]*frame), min(int((voice[-1]+1)*frame),len(samples))

def key(row):
    return hashlib.sha256((row['language']+'\n'+row['text']+'\n'+row['phonemes']+('careful' if row.get('careful') else '')).encode()).hexdigest()[:20]

def render(rows, models, target, lang):
    from piper_tts import SynthesisConfig
    voice=load_voice(models,lang)
    for i,row in enumerate(rows):
        if row["language"]!=lang: continue
        prefix=target/key(row)
        if prefix.with_suffix('.json').exists():continue
        text=row['text']
        letter=text.startswith('@letter/')
        words=len(text.split())
        short=words<=2
        scale=1.17 if lang=='de' else 1.24
        if short:scale+=.06
        if words==1 and row['old']<=.4:scale+=.08 if lang=='de' else .16
        if letter:scale=1.29
        # Use authored phonemes to keep pronunciation stable across phonemizer updates.
        prompt='[['+row['phonemes']+']]'
        tokens=voice.phonemize(prompt)
        if len(tokens)!=1 or not all(p in voice.config.phoneme_id_map for p in tokens[0]):
            raise ValueError((text,tokens))
        minimum=max(.405 if lang=='de' else .345, row['old']*1.13)
        if row["reason"]=="pronunciation":minimum=max(.45,row["old"]*.89)
        if letter:minimum=.36
        if row.get('careful'):
            scale=1.48 if lang=='de' else 1.56
            minimum=max(minimum,.47 if lang=='de' else .395)
        normal=0
        report=[]
        for take in (["normal","slow"] if row['paired'] else ["normal"]):
            best=None
            if take=='slow':
                minimum=normal*1.14
                scale=report[0]['scale']*1.205
            for trial in range(4):
                scale=round(min(1.96 if take=='slow' else 1.64,scale),4)
                settings=SynthesisConfig(length_scale=scale,noise_scale=.43,noise_w_scale=.10)
                chunk,=voice.synthesize(prompt,settings)
                assert chunk.sample_rate==RATE
                audio=chunk.audio_float_array
                a,b=measure(audio)
                length=(b-a)/RATE
                # Reject speech much longer than the intended word or phrase.
                penalty=max(0,minimum-length)*10+max(0,length-max(.83,minimum*1.65))*2
                if row.get('careful'):
                    ix=np.flatnonzero(np.abs(audio)>.04)
                    body=(ix[-1]-ix[0])/RATE if len(ix) else 0
                    penalty+=max(0,.33-body)*3
                if best is None or penalty<best[0]:best=penalty,audio,scale,length
                if penalty==0:break
                scale*=min(1.25,max(.87,minimum*1.08/length))
            _,audio,chosen,length=best
            if take=="normal":normal=length
            # Keep weak consonants, including signal below the activity threshold.
            a,b=measure(audio)
            audio=audio[max(0,a-round(.10*RATE)):min(len(audio),b+round(.135*RATE))].copy()
            audio*=.79/max(.01,float(np.max(np.abs(audio))))
            fade=np.linspace(0,1,round(.002*RATE),dtype=np.float32)
            audio[:len(fade)]*=fade
            audio[-len(fade):]*=fade[::-1]
            audio=np.pad(audio,(round(.10*RATE),round(.165*RATE)))
            filename=prefix.name+'-'+take+'.wav'
            sf.write(target/filename,audio,RATE,subtype="PCM_16")
            report.append(dict(file=filename,take=take,scale=chosen,active=round(length,4)))
        prefix.with_suffix('.json').write_text(json.dumps(dict(row,takes=report),ensure_ascii=False))
        if i%20==0:print(i,text,report[0]['active'],flush=True)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('script',type=Path)
    p.add_argument('models',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('language',choices=['de','en','pack'])
    args=p.parse_args()
    rows=json.loads(args.script.read_bytes())
    assert len(set((r['language'],r['text']) for r in rows))==len(rows)
    args.output.mkdir(parents=True,exist_ok=True)
    if args.language=='pack':pack(rows,args.output)
    else:render(rows,args.models,args.output,args.language)
def pack(rows, target):
    """Write independent, bounded MP3 files and verify each decoded cue."""
    folder=target/'distribution'
    folder.mkdir(exist_ok=True)
    index={"de":{},"en":{}}
    for lang in ("de","en"):
        counter=0
        samples=[]
        size=0
        def finish():
            if not samples:return
            encoded=folder/f"clear-{lang}-{counter}.mp3"
            pcm=np.concatenate(samples)*.78
            subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-f","f32le","-ac","1",
                            "-ar",str(RATE),"-i","pipe:0","-map_metadata","-1","-codec:a",
                            "libmp3lame","-b:a","56k","-ar",str(RATE),str(encoded)],
                           input=pcm.astype("<f4").tobytes(),check=True)
            audio,hz=sf.read(encoded,dtype="float32")
            if hz!=RATE or abs(len(audio)-len(pcm))>RATE*.01 or np.max(np.abs(audio))>=.98:
                raise ValueError((str(encoded),len(audio),len(pcm),np.max(np.abs(audio))))
            for text,entry in index[lang].items():
                if entry[0]!=counter:continue
                durations=[]
                for start,length in zip(entry[1::2],entry[2::2]):
                    part=audio[round(start*RATE/1000):round((start+length)*RATE/1000)]
                    a,b=measure(part)
                    if a<RATE*.065 or b>len(part)-RATE*.115:raise ValueError(("boundary",text))
                    durations.append((b-a)/RATE)
                if len(durations)==2 and durations[1]<durations[0]*1.115:
                    print("slow review", json.dumps([lang,text,durations],ensure_ascii=False))
        for row in rows:
            if row['language']!=lang:continue
            files=json.loads((target/(key(row)+".json")).read_text())['takes']
            if not row['paired']:files=files[:1]
            if len(files)!=1+int(row['paired']):raise ValueError(row['text'])
            parts=[]
            for take in files:
                audio,hz=sf.read(target/take['file'],dtype='float32')
                assert hz==RATE
                parts.append(audio)
            # Keep the initial set of greetings small on a cold connection.
            if size+sum(len(t)for t in parts)>(7 if counter==0 else 22)*RATE:
                finish()
                counter+=1
                size=0
                samples=[]
            entry=[counter]
            for clip in parts:
                at=round(size*1000/RATE)
                size+=len(clip)
                entry.extend([at,round(size*1000/RATE)-at])
                samples.append(clip)
                samples.append(np.zeros(round(.055*RATE),dtype=np.float32))
                size+=len(samples[-1])
            index[lang][row["text"]]=entry
        finish()
        print(lang,len(index[lang]),'entries in',counter+1,'reels')
    (folder/"clear-speech.js").write_text(
        "// Generated by tools/speech-retakes.py. Reel, start and length in ms, optional slow start and length.\n"
        +"export const retakes="+json.dumps(index,ensure_ascii=False,separators=(',',':'))+";\n")

if __name__=="__main__":main()
