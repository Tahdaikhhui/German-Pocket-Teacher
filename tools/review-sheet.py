"""Create a standalone review page beside audio-manifest.csv. No learner records."""
import base64, csv, hashlib, json, sys
from pathlib import Path
out=Path(sys.argv[1])
offline="--priority-offline" in sys.argv[2:]
root=Path(__file__).resolve().parents[1]
with (out/'audio-manifest.csv').open(encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f))
routes=json.loads((out/'audio-routes.json').read_text())['rows']
# A partial or stale comparison must never label a different cue.
pending={}
unmatched=set()
comparison=out/'heard-evidence.csv'
# Coach and mock comparisons share the same fingerprinted cue schema.
# Older report directories may only have the original mock comparison.
for report in (comparison,out/'coach-evidence.csv'):
    if not report.exists():continue
    with report.open(encoding='utf-8-sig',newline='') as f:
        for item in csv.DictReader(f):
            if item['recognized_evidence']!='False':continue
            cue=(item['asset'],float(item['start_s']),float(item['duration_s']),item['sha256'])
            pending.setdefault(cue,[]).append(item['evidence'])
            unmatched.add((item['id'],item['evidence']))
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
# The portable queue is a private QA deliverable. Keep embedded media out
# of the Pages build. Hash and validate both takes against the same snapshot.
bank={}
if offline:
    if not comparison.exists():
        raise ValueError("Create heard-evidence.csv for this checkout first.")
    focus={
        "l10-b1-02":"Donnerstag · Mittwochabend · gemeinsamen",
        "l10-b1-04":"neue Verkehrsregeln",
        "l10-b1-08":"Sonderausstellung",
        "l10-b2-06":"vorherige Anmeldung",
        "v20-a1-breakfast-l":"Möchten · bitte",
        "v20-b1-repair-l":"den Defekt",
        "v182-a1-50-h1":"Willkommen · in Ihrer Buchung · auschecken",
        "v182-a1-50-h2":"einen Brief · Abholkarte",
        "v182-a1-50-h3":"Personalausweis · Dienstag",
        "v182-a2-50-h1":"vier Nächte · auschecken",
        "v182-a2-50-h2":"Paketshop · Möglichkeiten",
        "v182-a2-50-h3":"Mitgliedskarte · Rückgabetermin",
        "v182-a2-50-h4":"Abholung · bar bezahlen",
    }
    lookup={(r[3],r[4],r[5]):r for r in data}
    selected=[]
    for route in routes:
        if route["area"] not in ("mock","listening"):
            continue
        key=route["id"]
        def take(mode):
            (cut,)=route[mode]
            filename,start,duration,stretch=cut
            item=lookup[("assets/study-audio/"+filename,start,duration)]
            if item[2]!=route["text"]:
                raise ValueError("Stale script for "+key)
            return item, [item[3],start,duration,item[6],stretch]
        normal,fast=take("normal")
        if not (normal[12] or key in focus):
            continue
        _,slow=take("slow")
        for path,_,_,digest,_ in (fast,slow):
            if digest in bank:
                continue
            asset=(root/path).resolve()
            if not asset.is_relative_to(root/"assets"/"study-audio") or asset.suffix!=".mp3":
                raise ValueError("Unexpected asset "+path)
            raw=asset.read_bytes()
            if hashlib.sha256(raw).hexdigest()!=digest:
                raise ValueError("Regenerate the QA manifest for "+path)
            bank[digest]=base64.b64encode(raw).decode("ascii")
        item=normal.copy()
        item[10]=key
        item[12]=" · ".join(dict.fromkeys(filter(None,[focus.get(key),item[12]])))
        group="studio" if route["area"]=="listening" else "paper50" if "-50-" in key else "exam"
        selected.append(item+[[fast,slow],group])
    by_route={r[10]:r[12] for r in selected}
    if any(phrase not in by_route.get(key,"") for key,phrase in unmatched):
        raise ValueError("The priority sheet is missing an unmatched listening clue. Rebuild both comparisons.")
    if not set(focus).issubset(by_route) or not any(r[14]=="exam" for r in selected):
        raise ValueError("Incomplete priority snapshot")
    data=sorted(selected,key=lambda r:(["studio","paper50","exam"].index(r[14]),r[10]))
    if len(set(r[0] for r in data)) != len(data):
        raise ValueError("Ambiguous manifest identities in review queue")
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
<p id="intro">Only Play contacts the public academy. The file must match the audit fingerprint. Notes stay in this tab. Export them before closing.</p>
<details id="guide"><summary>How to review</summary><p>Compare the complete text with the take. Check vowel length, umlauts, word stress, articulation, intonation, pacing, voice consistency, silence and edit points. For letters, assess the name separately from the sound in a word. Mark uncertain cases for another listener.</p><p>These are raw source cuts. The player on the site also applies balancing and can stretch a normal take. A raw peak flag alone cannot establish audible clipping. Use the site for a final comparison. An index entry may be an older alternative.</p></details>
<label>Filter <select id="filter"><option value="priority">Priority recordings in use</option><option value="exam" id="examOption">Listening phrases to recheck</option><option value="flag">Signal or timing flags</option><option value="de">All German</option><option value="en">All English</option><option value="all">Entire register</option></select></label>
<label>Find a word, activity or file <input type="search" id="term" placeholder="e.g. a2-50 or König"></label>
<nav><button id="prev">Previous</button> <span id="count"></span> <button id="next">Next</button></nav>
<section id="card"><div id="tag"></div><div id="blind" hidden><p>Listen first and write down what you heard. Automatic transcription can mishear words, names or numbers.</p><button id="reveal" aria-expanded="false" aria-controls="script">Reveal script and flagged words</button></div>
<div id="script"><h2 id="text"></h2><p id="inspect" lang="de"></p></div><p id="use"></p><small id="file"></small>
<p><button id="play" class="primary">Play source take</button> <button id="slow" hidden>Play slow</button> <button id="stop">Stop</button></p>
<p role="status" id="msg"></p>
<label>Reviewer <input id="who" maxlength="100"></label>
<label>Decision <select id="choice"><option value="">Pending</option><option>Accept this take</option><option>Record again</option><option>Check with another listener</option></select></label>
<label>Observation or time of issue<textarea id="note" maxlength="1500"></textarea></label>
<button id="save">Record decision</button> </section>
<button id="export" class="primary">Export review JSON</button> <span id="total" role="status">0 decisions</span>
<label>Resume exported decisions <input id="import" type="file" accept=".json,application/json"></label>
<p role="status" id="result"></p>
MEDIA
<script>
DSP
const offline=PORTABLE;
const data=DATASET, el=id=>document.getElementById(id);
let pos=0,subset=[],ctx,node,token=0,cache=null;
const notes=new Map();
if(offline){
 el("filter").innerHTML='<option value="all">All priority messages</option><option value="studio">Listening Studio</option><option value="paper50">Mock 50</option><option value="exam">Other exam rechecks</option>';
 el("intro").textContent="Offline listening review · "+data.length+" messages. Listen before you read. Export your decisions before closing this tab.";
 el("guide").lastElementChild.textContent="Compare both speeds. This copy uses the academy’s playback processing and embedded MP3 files. Use a name or alias for your exported notes.";
 el("play").textContent="Play normal";
 el("slow").hidden=false;
 el("who").labels[0].firstChild.textContent="Reviewer name or alias ";
} else if(!data.some(r=>r[12]))el('examOption').remove();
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
 const blind=offline||el('filter').value==='exam';
 el('blind').hidden=!blind;cover(blind);
 el('inspect').textContent=blind?'Noch einmal hören · '+r[12]:'';
 el('inspect').hidden=!blind;
 el('text').textContent=r[2];el('text').lang=r[1];el('use').textContent=(r[10]||'Unconfirmed or alternate route')+(r[8]?' · '+r[8]:'');
 el('file').textContent=r[3]+' at '+r[4]+' s';
 const n=notes.get(r[0]);if(n)el('who').value=n.reviewer;el('choice').value=n?.decision||'';el('note').value=n?.note||'';
}
function filter(){
 const key=el('filter').value,q=el('term').value.trim().toLocaleLowerCase('de');
 subset=data.filter(r=>(offline?key==='all'||r[14]===key:key==='all'||key===r[1]||(key==='priority'&&r[7]&&r[10])||(key==='flag'&&r[8])||(key==='exam'&&r[12]))&&(!q||[r[2],r[3],r[7],r[10]].join(' ').toLocaleLowerCase('de').includes(q)));
 pos=0;refresh();
}
async function play(slow){
 stop();const current=token,r=subset[pos];el('msg').textContent='Checking audio…';
 try{
  ctx??=new AudioContext();await ctx.resume();
  if(token!==current)return;
  const [file,start,duration,digest,stretch]=offline?r[13][Number(slow)]:[r[3],r[4],r[5],r[6],false];
  if(cache?.hash!==digest){
    let raw;
    if(offline){
      const encoded=el("src-"+digest).textContent;
      raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer;
    }else{
      const response=await fetch('https://tahdaikhhui.github.io/German-Pocket-Teacher/'+file);
      if(!response.ok)throw Error('Unavailable');
      raw=await response.arrayBuffer();
    }
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==digest)throw Error('Fingerprint changed. Refresh the audit before reviewing.');
    const buffer=await ctx.decodeAudioData(raw);if(token!==current)return;cache={hash,buffer};
  }
  if(token!==current)return;
  node=ctx.createBufferSource();
  if(offline){
    const samples=extract(cache.buffer,start,duration,stretch);
    node.buffer=ctx.createBuffer(1,samples.length,cache.buffer.sampleRate);
    node.buffer.copyToChannel(samples,0);
  }else node.buffer=cache.buffer;
  node.connect(ctx.destination);
  node.onended=()=>{if(token===current){el('msg').textContent='Finished';node=null}};
  if(offline)node.start();else node.start(0,start,duration);el('msg').textContent=slow?'Playing slowly':'Playing';
 }catch(e){if(token===current)el('msg').textContent='Cannot play this take. '+e.message}
};
el('play').onclick=()=>play(false);el('slow').onclick=()=>play(true);
el('stop').onclick=stop;
el('next').onclick=()=>{pos++;refresh()};el('prev').onclick=()=>{pos--;refresh()};
el('term').oninput=filter;el('filter').onchange=filter;
el('save').onclick=()=>{
 const r=subset[pos],reviewer=el('who').value.trim(),decision=el('choice').value;
 if(!reviewer||!decision){el('msg').textContent='Enter a reviewer and a decision.';return}
 notes.set(r[0],{id:r[0],...(offline?{route:r[10],slowSha256:r[13][1][3]}:{}),sha256:r[6],asset:r[3],start:r[4],duration:r[5],script:r[2],reviewer,decision,note:el('note').value,date:new Date().toISOString()});
 el('total').textContent=notes.size+(notes.size===1?' decision':' decisions');el('msg').textContent='Recorded in this tab. Export before closing.';
};
el('import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
   if(file.size>16000000)throw Error();
   const rows=JSON.parse(await file.text());
   if(!Array.isArray(rows)||rows.length>data.length)throw Error();
   const byId=new Map(data.map(r=>[r[0],r])), additions=new Map();
   const choices=Array.from(el('choice').options,o=>o.value).filter(Boolean);
   for(const v of rows){
     const r=byId.get(v?.id);
     if(!r||v.sha256!==r[6]||v.asset!==r[3]||v.start!==r[4]||v.duration!==r[5]||v.script!==r[2]||
        (offline&&(v.route!==r[10]||v.slowSha256!==r[13][1][3]))||
        !choices.includes(v.decision)||typeof v.reviewer!=="string"||!v.reviewer.trim()||v.reviewer.length>100||
        typeof v.note!=="string"||v.note.length>1500||typeof v.date!=="string"||!Number.isFinite(Date.parse(v.date)))throw Error();
     if(!notes.has(v.id))additions.set(v.id,v);
   }
   for(const [id,v] of additions)notes.set(id,v);
   el('result').textContent=additions.size+(additions.size===1?" decision":" decisions")+" added. Existing decisions kept.";
   el('total').textContent=notes.size+(notes.size===1?' decision':' decisions');refresh();
 }catch{el('result').textContent="Choose an exported review from this audio snapshot. Nothing was changed."}
 e.target.value="";
};
el('export').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify([...notes.values()],null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='listening-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
};
filter();
</script></body></html>"""
dsp=(root/"js"/"speech-dsp.js").read_text().replace("export function ","function ") if offline else ""
media="".join('<script type="application/octet-stream" id="src-'+digest+'">'+encoded+'</script>' for digest,encoded in bank.items())
html=html.replace("PORTABLE",json.dumps(offline)).replace("DSP",dsp)
html=html.replace("DATASET",json.dumps(data,ensure_ascii=False,separators=(",",":")).replace("<",r"\u003c"))
name="Priority-listening.html" if offline else "Listen-and-review.html"
(out/name).write_text(html.replace("MEDIA",media,1),encoding="utf8")
if offline:
    (out/"priority-targets.json").write_text(json.dumps([r[10] for r in data],indent=2)+"\n",encoding="utf8")
print(name,len(data),"entries",len(bank),"embedded assets")
