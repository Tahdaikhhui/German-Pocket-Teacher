"""Build a reproducible cue register from the checked-out site. Requires numpy and soundfile with MP3 support."""
from collections import defaultdict, Counter
from pathlib import Path
import csv, gzip, hashlib, json, re, sys
import numpy as np
import soundfile as sf

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
def data(name):
    path = root / 'data' / (name + '.json')
    return json.loads(path.read_bytes() if path.exists() else gzip.decompress(path.with_suffix('.json.gz').read_bytes()))
def index(name):
    src = (root / 'js' / (name + '.js')).read_text(encoding='utf8')
    return json.JSONDecoder().raw_decode(src[src.index('{'):])[0]
def table(name, rows):
    with (out / (name+'.csv')).open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

groups = defaultdict(list)
def add(bank, lang, key, path, start=0, seconds=None, speed='normal', source=''):
    groups['assets/'+path].append((bank,lang,key,start,seconds,speed,source))
packed = data('speech-map')
for bank in ['study-audio-index','journey-clips','neural-audio-index','scene-clips','academy-clips',
             'sound-core','sound-domain','sound-gym','sound-pattern','sound-dialogue','speech-fixes','usage31','audio-topics-v1','audio-words-v1']:
    values = data(bank) if bank=='usage31' or bank.startswith('audio-') else index(bank)
    if bank=='journey-clips': assert values==packed['recordings']
    if bank=='sound-core': assert values==packed['core']
    if bank.startswith('sound-'): values={'de':values}
    for lang, mapping in values.items():
        for key, cue in mapping.items():
            for speed,(file,off,seconds) in (cue if isinstance(cue,dict) else {'normal':cue}).items():
                add(bank,lang,key,'study-audio/'+file,off,seconds,speed)
print('Indexed cues',sum(map(len,groups.values())),flush=True)
revised = index('clear-speech')
script = json.loads((root/'tools/retakes-v1.json').read_bytes())
assert {(r["language"],r["text"]) for r in script} == {
    (lang,key) for lang,entries in revised.items() for key in entries
}
for lang,entries in revised.items():
    for key,(reel,*times) in entries.items():
        assert len(times) in (2,4)
        for i in range(0,len(times),2):
            add('clear-speech',lang,key,f'study-audio/clear-{lang}-{reel}.mp3',
                times[i]/1000,times[i+1]/1000,'normal' if i==0 else 'slow',
                'tools/retakes-v1.json')
for key,v in index('native-word-index').items():
    if v.get('file') and not v.get('external'):
        add('native-word-index','de',key,'native-examples/'+v['file'],source=v['source'])
seminars = data('seminars')
for key,v in seminars.items():
    add('seminars','de',v['questions'][1]['text'],'study-audio/'+v['clip'],source=key)
# Reuse the same cue and transcript. Record the C2 mappings without
# counting the original recording a second time in the audio totals.
table('c2-listening', [
    dict(lesson=key, original=unit['audio'], language='de',
         asset='assets/study-audio/'+seminars[unit['audio']]['clip'],
         transcript=seminars[unit['audio']]['questions'][1]['text'])
    for key,unit in data('c2-v1').items()
])
welcome = (root/'js/welcome.js').read_text().split('const greetings = {')[1].split('};')[0]
for period,lines in re.findall(r'(\w+):\s*\[([^\]]+)\]',welcome):
    add('welcome','de',' '.join(re.findall(r'"([^"]*)"',lines)[:2]),'study-audio/welcome-'+period+'.mp3')
assert sum('welcome-' in k for k in groups)==5
priority = defaultdict(list)
for level in ['a1','a2']:
    for track in data('exams/'+level+'-50')['hoer_tracks']: priority[track['s']].append(track['f'])
for s in data('advanced-certification-v16_4')['sets']: priority[s['listeningAudio']].append(s['id'])
for d in data('dictation-v13')['prompts']: priority[d['de']].append(d['id'])
for letter in 'ABCIÄÜ':priority['@letter/'+letter].append('Alphabet Lab')
rows,files=[],[]
existing={str(f.relative_to(root)) for f in (root/'assets').rglob('*.mp3')}
missing=set(groups)-existing
if missing: raise ValueError(sorted(missing))
def db(v):return round(float(20*np.log10(max(float(v),1e-9))),2)
for path in sorted(existing):
    f=root/path
    sha=hashlib.sha256(f.read_bytes()).hexdigest()
    samples,rate=sf.read(f,dtype='float32',always_2d=True)
    assert np.isfinite(samples).all() and len(samples),path
    signal=samples[:,0]
    duration=len(signal)/rate
    files.append(dict(asset=path,sha256=sha,seconds=round(duration,6),hz=rate,channels=samples.shape[1],
                      cues=len(groups[path]),raw_peak_dbfs=db(np.max(np.abs(samples))),bytes=f.stat().st_size))
    if not groups[path]: add('unmapped','unknown','',path[7:])
    for bank,lang,key,start,length,speed,source in groups[path]:
        seconds=duration if length is None else length
        a,b=round(start*rate),round((start+seconds)*rate)
        x=signal[a:b]
        flags=[]
        if a<0 or seconds<=0 or b>len(signal)+rate*.02 or not len(x): raise ValueError((path,key,start,seconds))
        if bank=='unmapped': flags.append('unmapped')
        frame=round(rate*.02)
        power=np.add.reduceat(x*x,np.arange(0,len(x),frame))/frame
        speech=np.flatnonzero(power>1e-5)
        if not len(speech): raise ValueError(('silent',path,key))
        lead=int(speech[0])*20
        tail=max(0,round(len(x)*1000/rate)-(int(speech[-1])+1)*20)
        gap=int(np.diff(speech).max(initial=1)-1)*20
        peak=np.max(np.abs(x))
        if peak>=1:flags.append('raw peak >= 0 dBFS')
        if lead>350 or tail>500:flags.append('edge silence')
        if gap>=950:flags.append('pause >= 950 ms')
        if seconds<.24:flags.append('short cue')
        words=key.split('\n',1)[-1] if key.startswith('@model/') else key.removeprefix('@letter/')
        wpm=round(len(words.split())*60/seconds)
        if len(words.split())>=10 and (wpm>205 or wpm<65):flags.append('check pace')
        cue_id=hashlib.sha256(json.dumps([sha,start,seconds,lang,key,speed,bank]).encode()).hexdigest()[:24]
        rows.append(dict(id=cue_id,language=lang,source_text=words,lookup=key,bank=bank,take=speed,
            asset=path,start_s=start,duration_s=round(seconds,6),sha256=sha,source=source,focus=' / '.join(priority.get(key,[])),
            technical='decoded, bounded, signal present',linguistic_review='pending',transcript_match='unverified',
            raw_peak_dbfs=db(peak),active_dbfs=db(np.sqrt(power[speech].mean())),lead_ms=lead,tail_ms=tail,
            longest_gap_ms=gap,estimated_wpm=wpm,flags=' | '.join(flags)))
assert len(rows)==len({x['id'] for x in rows})
table('audio-assets',files)
table('audio-manifest',rows)
table('audio-priorities',[r for r in rows if r['focus'] or r['flags']])
print(len(files),'files',len(rows),'rows',Counter(r['bank'] for r in rows))
print(Counter(flag for r in rows for flag in r['flags'].split(' | ') if flag))
print('Unmapped files', [r['asset'] for r in files if not r['cues']][:12])
