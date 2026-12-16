"""Create a standalone review page beside audio-manifest.csv. No learner records."""
import csv, json, sys
from pathlib import Path
out=Path(sys.argv[1])
with (out/'audio-manifest.csv').open(encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f))
routes=json.loads((out/'audio-routes.json').read_text())['rows']
# A partial or stale comparison must never label a different cue.
pending={}
comparison=out/'heard-evidence.csv'
if comparison.exists():
    with comparison.open(encoding='utf-8-sig',newline='') as f:
        for item in csv.DictReader(f):
            if item['recognized_evidence']!='False':continue
            cue=(item['asset'],float(item['start_s']),float(item['duration_s']),item['sha256'])
            pending.setdefault(cue,[]).append(item['evidence'])
active={}
for r in routes:
    for mode in ('normal','slow'):
        for asset,start,length,stretch in r[mode] or []:
            k=(asset,start,length)
            active.setdefault(k,set()).add(r['area']+' '+str(r['id']))
data=[]
for r in rows:
    path=r['asset']
    used=active.get((path.split('/')[-1],float(r['start_s']),float(r['duration_s'])),set())
    if 'native-examples/' in path:used={'human example'}
    if r['bank'] in ['seminars','welcome']:used={r['source'] or 'welcome'}
    phrases=pending.pop((path,float(r['start_s']),float(r['duration_s']),r['sha256']),[])
    data.append([r['id'],r['language'],r['source_text'],path,float(r['start_s']),float(r['duration_s']),
                 r['sha256'],r['focus'],r['flags'],r['take'],', '.join(sorted(used)),r['bank'],' · '.join(phrases)])
if pending:raise ValueError('Rebuild the evidence comparison for this manifest.')
data.sort(key=lambda x:(not bool(x[7] and x[10]),x[7]!='Alphabet Lab','-50-' not in x[7],not x[8],x[3],x[4]))
html="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>German Pocket Teacher · Listening review</title>
<style>
*{box-sizing:border-box}body{font:16px/1.55 system-ui;background:#f6f4ed;color:#183631;margin:auto;max-width:820px;padding:20px}
h1,h2{font-family:Georgia,serif;line-height:1.2}h1{font-size:34px}h2{font-size:25px;white-space:pre-line}
p,small{overflow-wrap:anywhere}section{background:white;padding:18px;border:1px solid #bccbc1;border-radius:14px;margin:14px 0}
button,select,input,textarea{font:inherit;border:1px solid #81988e;border-radius:8px;padding:10px;max-width:100%;margin:4px 0;color:inherit;background:white}
button{cursor:pointer;min-height:44px}button.primary{background:#125244;color:white}textarea{width:100%;min-height:80px}
label{display:block}#msg{color:#923b17;min-height:26px}#tag{font-weight:650;color:#166352}
:focus-visible{outline:3px solid #ad5000;outline-offset:2px}small{font-size:.88rem}summary{cursor:pointer}
</style>
<body><small>GERMAN POCKET TEACHER &nbsp; / &nbsp; AUDIO REVIEW</small><h1>Listen against the script</h1>
<p>Only Play contacts the public academy. The file must match the audit fingerprint. Notes stay in this tab. Export them before closing.</p>
<details><summary>How to review</summary><p>Compare the complete text with the take. Check vowel length, umlauts, word stress, articulation, intonation, pacing, voice consistency, silence and edit points. For letters, assess the name separately from the sound in a word. Mark uncertain cases for another listener.</p><p>These are raw source cuts. The player on the site also applies balancing and can stretch a normal take. A raw peak flag alone cannot establish audible clipping. Use the site for a final comparison. An index entry may be an older alternative.</p></details>
<label>Filter <select id="filter"><option value="priority">Priority recordings in use</option><option value="exam" id="examOption">Exam phrases to recheck</option><option value="flag">Signal or timing flags</option><option value="de">All German</option><option value="en">All English</option><option value="all">Entire register</option></select></label>
<label>Find a word, activity or file <input type="search" id="term" placeholder="e.g. a2-50 or König"></label>
<nav><button id="prev">Previous</button> <span id="count"></span> <button id="next">Next</button></nav>
<section id="card"><div id="tag"></div><div id="blind" hidden><p>Listen first and write down what you heard. Automatic transcription can mishear words, names or numbers.</p><button id="reveal" aria-expanded="false" aria-controls="script">Reveal script and flagged words</button></div>
<div id="script"><h2 id="text"></h2><p id="inspect" lang="de"></p></div><p id="use"></p><small id="file"></small>
<p><button id="play" class="primary">Play source take</button> <button id="stop">Stop</button></p>
<p role="status" id="msg"></p>
<label>Reviewer <input id="who" maxlength="100"></label>
<label>Decision <select id="choice"><option value="">Pending</option><option>Accept this take</option><option>Record again</option><option>Check with another listener</option></select></label>
<label>Observation or time of issue<textarea id="note" maxlength="1500"></textarea></label>
<button id="save">Record decision</button> </section>
<button id="export" class="primary">Export review JSON</button> <span id="total" role="status">0 decisions</span>
<script>
const data=DATASET, el=id=>document.getElementById(id);
let pos=0,subset=[],ctx,node,token=0,cache=null;
const notes=new Map();
if(!data.some(r=>r[12]))el('examOption').remove();
function cover(hidden){
 el('script').hidden=hidden;
 el('reveal').setAttribute('aria-expanded',String(!hidden));
 el('reveal').textContent=hidden?'Reveal script and flagged words':'Hide script';
}
el('reveal').onclick=()=>cover(!el('script').hidden);
function stop(){token++;if(node){node.onended=null;node.stop();node.disconnect();node=null}el('msg').textContent=''}
function refresh(){
 stop();const r=subset[pos];el('count').textContent=r?(pos+1)+' / '+subset.length:'No matches';
 el('prev').disabled=pos===0;el('next').disabled=pos+1>=subset.length;el('card').hidden=!r;if(!r)return;
 el('tag').textContent=r[1].toUpperCase()+' · '+r[9]+' · '+r[5].toFixed(2)+' s · '+r[11];
 const blind=el('filter').value==='exam';
 el('blind').hidden=!blind;cover(blind);
 el('inspect').textContent=blind?'Noch einmal hören · '+r[12]:'';
 el('inspect').hidden=!blind;
 el('text').textContent=r[2];el('text').lang=r[1];el('use').textContent=(r[10]||'Unconfirmed or alternate route')+(r[8]?' · '+r[8]:'');
 el('file').textContent=r[3]+' at '+r[4]+' s';
 const n=notes.get(r[0]);el('choice').value=n?.decision||'';el('note').value=n?.note||'';
}
function filter(){
 const key=el('filter').value,q=el('term').value.trim().toLocaleLowerCase('de');
 subset=data.filter(r=>(key==='all'||key===r[1]||(key==='priority'&&r[7]&&r[10])||(key==='flag'&&r[8])||(key==='exam'&&r[12]))&&(!q||[r[2],r[3],r[7],r[10]].join(' ').toLocaleLowerCase('de').includes(q)));
 pos=0;refresh();
}
el('play').onclick=async()=>{
 stop();const current=token,r=subset[pos];el('msg').textContent='Checking audio…';
 try{
  ctx??=new AudioContext();await ctx.resume();
  if(cache?.hash!==r[6]){
    const response=await fetch('https://tahdaikhhui.github.io/German-Pocket-Teacher/'+r[3]);
    if(!response.ok)throw Error('Unavailable');
    const raw=await response.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==r[6])throw Error('Fingerprint changed. Refresh the audit before reviewing.');
    const buffer=await ctx.decodeAudioData(raw);if(token!==current)return;cache={hash,buffer};
  }
  if(token!==current)return;
  node=ctx.createBufferSource();node.buffer=cache.buffer;node.connect(ctx.destination);
  node.onended=()=>{if(token===current){el('msg').textContent='Finished';node=null}};
  node.start(0,r[4],r[5]);el('msg').textContent='Playing';
 }catch(e){if(token===current)el('msg').textContent='Cannot play this take. '+e.message}
};
el('stop').onclick=stop;
el('next').onclick=()=>{pos++;refresh()};el('prev').onclick=()=>{pos--;refresh()};
el('term').oninput=filter;el('filter').onchange=filter;
el('save').onclick=()=>{
 const r=subset[pos],reviewer=el('who').value.trim(),decision=el('choice').value;
 if(!reviewer||!decision){el('msg').textContent='Enter a reviewer and a decision.';return}
 notes.set(r[0],{id:r[0],sha256:r[6],asset:r[3],start:r[4],duration:r[5],script:r[2],reviewer,decision,note:el('note').value,date:new Date().toISOString()});
 el('total').textContent=notes.size+' decisions';el('msg').textContent='Recorded in this tab. Export before closing.';
};
el('export').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify([...notes.values()],null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='listening-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
};
filter();
</script></body></html>"""
(out/'Listen-and-review.html').write_text(html.replace('DATASET',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')),encoding='utf8')
