"""Optional local ASR triage. Never treat transcript agreement as pronunciation approval."""
import argparse,csv,math,re,json,difflib,subprocess
from pathlib import Path
from faster_whisper import WhisperModel
import soundfile as sf
from scipy.signal import resample_poly
import numpy as np
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('output',type=Path,help='Directory containing audio-routes.json')
parser.add_argument('--model',default='small',help='Cached faster-whisper model name or local directory')
parser.add_argument('--all-papers',action='store_true')
parser.add_argument('--priority-slow',action='store_true',
    help='Use the portable review queue and the deployed slow processing at the source sample rate.')
args=parser.parse_args()
model=WhisperModel(args.model,device='cpu',compute_type='int8',cpu_threads=4,local_files_only=True)
rows=json.loads((args.output/'audio-routes.json').read_text())['rows']
def norm(s):return re.sub('[^a-zäöüß0-9]+',' ',s.lower()).strip()
def rank(r):
    if r['area']=='mock' and '-50-' in r['id']:return 0
    if r['area']=='advanced':return 1
    if r['area']=='dictation' and r['id'].startswith('a1-'):return 2
    return {'foundation':3,'lesson':4,'listening':5,'dictation':6,'mock':7}.get(r['area'],10)
if args.priority_slow:
    selected=set(json.loads((args.output/'priority-targets.json').read_text()))
    rows=[x for x in rows if x['id'] in selected and x['area'] in ('mock','listening')]
    if len(rows)!=len(selected) or {x['id'] for x in rows}!=selected:
        raise ValueError("Regenerate the priority review from this snapshot.")
file=args.output/('transcription-slow.csv' if args.priority_slow else 'transcription-triage.csv')
done=set()
if file.exists():
    with file.open(encoding='utf-8-sig') as f:
        done={(r['activity'],r['id'],r['script']) for r in csv.DictReader(f)}
with file.open('a',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f)
    if not f.tell():writer.writerow(['activity','id','script','machine_transcript','character_similarity','review'])
    for row in sorted(rows,key=rank):
        if not args.priority_slow and rank(row)>(7 if args.all_papers else 6):break
        key=(row['area'],row['id'],row['text'])
        if key in done:continue
        parts=[]
        for filename,offset,seconds,stretch in row['slow' if args.priority_slow else 'normal']:
            if Path(filename).name!=filename or not filename.endswith(".mp3"):
                raise ValueError("Invalid route")
            with sf.SoundFile(root/'assets/study-audio'/filename) as audio:
                rate=audio.samplerate
                audio.seek(round(offset*rate))
                samples=audio.read(round(seconds*rate),dtype='float32',always_2d=True)[:,0]
            if args.priority_slow:
                raw=subprocess.check_output(["node",str(root/"tools"/"process-cue.mjs"),
                    str(rate),"yes" if stretch else "no"],input=samples.tobytes())
                samples=np.frombuffer(raw,dtype="float32")
            divisor=math.gcd(16000,rate)
            parts.extend([resample_poly(samples,16000//divisor,rate//divisor),np.zeros(3200,'float32')])
        spans,_=model.transcribe(np.concatenate(parts),language='de',beam_size=3 if args.priority_slow else 2,condition_on_previous_text=False,temperature=0)
        text=' '.join(t.text.strip() for t in spans)
        ratio=round(difflib.SequenceMatcher(None,norm(row['text']),norm(text),autojunk=False).ratio(),3)
        writer.writerow([*key,text,ratio,'pending'])
        f.flush()
