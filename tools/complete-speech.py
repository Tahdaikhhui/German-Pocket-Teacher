"""Render missing bilingual prompts offline. Keep lossless staging files outside the site."""
import argparse
import hashlib
import json
from pathlib import Path
import runpy
import subprocess
import numpy as np
import soundfile as sf

helpers = runpy.run_path(str(Path(__file__).with_name('speech-retakes.py')))
RATE = helpers['RATE']
measure = helpers['measure']
helpers['MODELS']['en'] = ('en_US-ljspeech-medium','6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22','141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860')


def name(row):
    return hashlib.sha256(json.dumps(row, sort_keys=True).encode()).hexdigest()[:20]


def render(rows, models, dest, language):
    from piper_tts import SynthesisConfig
    voice = helpers['load_voice'](models, language)
    for i, row in enumerate(rows):
        if row['language'] != language:
            continue
        target = dest / (name(row) + '.wav')
        if target.exists():
            continue
        text = row.get('spoken', row['text']).replace('’', "'")
        text = text.replace("vom 3. März", "vom dritten März").replace("of 3 March", "of the third of March")
        words = len(text.split())
        if 'phonemes' in row:
            text = '[[' + row['phonemes'] + ']]'
            tokens = voice.phonemize(text)
            if len(tokens) != 1 or not set(tokens[0]) <= voice.config.phoneme_id_map.keys():
                raise ValueError(('unsupported phonemes',row))
        elif text[-1] not in '.!?':
            text = text.rstrip(':') + '.'
        scale = (1.12 if language == 'de' else 1.13) if words > 2 else 1.28
        deliberate = row.get('pace') == 'deliberate'
        if deliberate:
            scale = 1.35 if words > 2 else 1.52
        for attempt in range(4):
            settings = SynthesisConfig(length_scale=scale, noise_scale=.43, noise_w_scale=.10)
            parts = []
            for chunk in voice.synthesize(text, settings):
                if chunk.sample_rate != RATE:
                    raise ValueError(row)
                x = chunk.audio_float_array
                a, b = measure(x)
                if parts:
                    parts.append(np.zeros(round(RATE * .14), dtype=np.float32))
                parts.append(x[max(0,a-round(.10*RATE)):b+round(.14*RATE)])
            audio = np.concatenate(parts)
            a, b = measure(audio)
            duration = (b-a)/RATE
            minimum = max(.44, len(''.join(row['text'].split())) / 19, words / 3.8)
            if deliberate:
                minimum = max(minimum, len(row['text'].split()) / 3.45)
            if duration >= minimum:
                break
            scale = min(1.82 if deliberate else 1.58, scale * min(1.2,minimum/duration*1.04))
        if duration < .88*minimum or duration > max(1.9,minimum*3.2):
            print('review',i,row['text'],duration,minimum,flush=True)
        audio *= .72 / np.max(np.abs(audio))
        fade = np.linspace(0, 1, round(RATE*.002))
        audio[:len(fade)] *= fade
        audio[-len(fade):] *= fade[::-1]
        audio = np.pad(audio,(round(.11*RATE),round(.17*RATE)))
        sf.write(target.with_suffix('.tmp.wav'),audio,RATE,subtype='PCM_16')
        target.with_suffix('.tmp.wav').replace(target)
        if i % 50 == 0:
            print(i,row['text'],round(duration,3),flush=True)


def scripts():
    """Keep order stable, reuse recordings and retain exceptional unpaired sentences."""
    import gzip
    import re
    root = Path(__file__).resolve().parents[1]

    def data(n):
        return json.loads(gzip.decompress((root / 'data' / (n+'.json.gz')).read_bytes()))

    def table(n):
        s = (root / 'js' / (n+'.js')).read_text()
        return json.JSONDecoder().raw_decode(s[s.index('{'):])[0]

    speech = data('speech-map')
    sources = [speech['recordings'], table('study-audio-index'), table('neural-audio-index'),
               table('clear-speech'), data('usage31'), table('academy-clips')]
    seen = {(lang,key) for source in sources for lang in ('de','en') for key in source[lang]}
    seen.update(('de',key) for key in speech['core'])
    rows = []

    def add(bank, lang, text):
        if (lang,text) not in seen:
            rows.append(dict(bank=bank,language=lang,text=text))
            seen.add((lang,text))

    domains = data('domains-v14')['domains']
    base = {s['en'] for d in domains for s in d['sentences'] if '-v14-' not in s['id']}
    for d in domains:
        for entry in d['glossary']:
            add('topics','en',entry['en'])
    for d in domains:
        for s in d['sentences']:
            text = s['en']
            quote = re.fullmatch(r'([^“]+:) “([^”]+)”', text)
            parts = re.split(r'(?<=[.!?]) +', text)
            if text not in base and quote and quote[2] in base:
                add('topics','en',quote[1])
            elif text in base or len(parts) != 2 or not set(parts) <= base:
                add('topics','en',text)
    for row in data('reference.v2')['sentences']:
        add('words','en',row['en'])
    for lang in ('de','en'):
        for row in data('lexicon.v2')['entries']:
            add('words',lang,row['example'][lang])
    return rows + json.loads(Path(__file__).with_name('pronunciation-fixes.json').read_bytes())


def encode(group, samples, dest):
    pcm = np.concatenate(samples).astype('<f4')
    tmp = dest / (group + '.mp3')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','f32le','-ac','1',
                    '-ar',str(RATE),'-i','pipe:0','-map_metadata','-1','-codec:a',
                    'libmp3lame','-b:a','56k','-ar',str(RATE),str(tmp)],
                   input=pcm.tobytes(),check=True)
    digest = hashlib.sha256(tmp.read_bytes()).hexdigest()[:14]
    file = tmp.with_name(group + '-' + digest + '.mp3')
    tmp.replace(file)
    audio, rate = sf.read(file,dtype='float32')
    # MP3 gapless metadata can leave a few extra silent samples at EOF.
    # Reject missing samples, audible tails and any drift beyond 5 ms.
    padding = len(audio) - len(pcm)
    if (rate != RATE or not 0 <= padding <= RATE*.005 or
            np.max(np.abs(audio[len(pcm):]), initial=0) > .001 or
            not np.isfinite(audio).all() or np.max(np.abs(audio)) >= .98):
        raise ValueError(file)
    return file.name, audio


def pack(rows, dest, bank):
    import gzip
    folder = dest / 'distribution'
    folder.mkdir(exist_ok=True)
    index = {'de':{}, 'en':{}}
    for lang in ('de','en'):
        batch, parts, size = [], [], 0

        def finish():
            if not batch:
                return
            file, audio = encode('study-'+bank+'-'+lang, parts, folder)
            for text, at, length in batch:
                a, b = measure(audio[at:at+length])
                if a < RATE*.08 or b > length-RATE*.12:
                    raise ValueError(('boundary',text,file))
                if text in index[lang]:
                    raise ValueError(('duplicate',text))
                index[lang][text] = [file, round(at/RATE,6), round(length/RATE,6)]

        for row in rows:
            if row['language'] != lang or row['bank'] != bank:
                continue
            x, hz = sf.read(dest / (name(row)+'.wav'),dtype='float32')
            if hz != RATE or x.ndim != 1:
                raise ValueError(row)
            # Keep the earlier reels byte-identical when appending a correction set.
            if row.get('new_reel') or size + len(x) > 45 * RATE:
                finish()
                batch, parts, size = [], [], 0
            batch.append((row['text'],size,len(x)))
            gap = np.zeros(round(.055*RATE),dtype=np.float32)
            parts.extend([x,gap])
            size += len(x)+len(gap)
        finish()
    payload = json.dumps(index,ensure_ascii=False,separators=(',',':')).encode()
    if bank == 'corrections':
        (folder / 'speech-fixes.js').write_bytes(b'export const fixes='+payload+b';\n')
    else:
        (folder / ('audio-'+bank+'-v1.json.gz')).write_bytes(gzip.compress(payload,mtime=0))
    print(bank,{k:len(v) for k,v in index.items()})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('models',type=Path)
    parser.add_argument('staging',type=Path)
    parser.add_argument('bank',choices=['words','topics','corrections'])
    parser.add_argument('action',choices=['de','en','pack'])
    args = parser.parse_args()
    args.staging.mkdir(parents=True, exist_ok=True)
    jobs = [row for row in scripts() if row['bank'] == args.bank]
    if args.action == 'pack':
        pack(jobs,args.staging,args.bank)
    else:
        render(jobs,args.models,args.staging,args.action)
