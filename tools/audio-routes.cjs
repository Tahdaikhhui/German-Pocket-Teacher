// Resolve the deployed player in its actual section. Only read published data.
const {chromium} = require('playwright');
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const base = process.env.SITE_ROOT || 'http://127.0.0.1:8321/German-Pocket-Teacher/';
function read(name) {
  const f=path.join(__dirname,'../data/',name+'.json');
  return JSON.parse(fs.existsSync(f)?fs.readFileSync(f):zlib.gunzipSync(fs.readFileSync(f+'.gz')));
}
const groups = {};
function add(route, area, id, text, lang='de', optional=false) {
  if (!text) throw Error(area+' '+id);
  (groups[route]??=[]).push({area,id,text,lang,optional});
}
const f=read('foundation-v16');
for (const l of f.letters) {
  add('pre-a1','letter',l.letter,'@letter/'+l.letter);
  add('pre-a1','example',l.letter,l.example);
}
for (const n of f.numbers) add('pre-a1','number',n.de,n.de);
for (const u of f.units) {
  add('pre-a1','foundation',u.id,u.listening.de);
  for (const v of [...u.vocab,...u.examples]) add('pre-a1','foundation phrase',u.id,v.de);
}
for (const r of read('pronunciation.v2').rules) for(const x of r.examples) add('sounds','contrast',r.id,x.de);
for (const u of read('lessons.v2').units) {
  add('lessons/A1-01','lesson',u.id,u.reading.map(x=>x.de).join(' '));
  for(const x of u.reading) add('lessons/A1-01','line',u.id,x.de);
  for(const x of u.vocabulary) add('lessons/A1-01','lesson vocabulary',u.id,x.de,'de',true);
}
for (const l of read('lexicon.v2').entries) {
  add('library','word',l.id,l.audioText||l.de);
  add('library','translation',l.id,l.en,'en');
  for(const lang of ['de','en'])add('library','usage '+lang,l.id,l.example[lang],lang,true);
}
for (const x of read('reference.v2').grammar) add('grammar','grammar',x.id,x.example);
for (const x of read('reference.v2').sentences) add('sentences','sentence',x.id,x.de);
for (const x of read('patterns-v10').items) add('patterns','pattern',x.id,x.de);
for (const type of ['listening','reading','speaking'])
  for (const x of read(type+'-v10').items) add(type,type,x.id,x.de||x.helpDe);
for (const x of read('dictation-v13').prompts) add('dictation','dictation',x.id,x.de);
for (const u of read('scenarios')) for(const r of u.rounds) {
  add('scenarios','scene',u.id,r.de);
  add('scenarios','response',u.id,r.model);
}
for (const x of read('assessments.v1').assessments) add('exams','assessment',x.id,x.listening.de);
for (const x of read('advanced-certification-v16_4').sets) add('certification/advanced','advanced',x.id,x.listeningAudio);
for (const l of ['a1','a2']) for(let n=1;n<=50;n++){
  const id=l+'-'+n,m=read('exams/'+id);
  for (const t of m.hoer_tracks) add('certification/mock/?level=A1&test=1','mock',t.f,t.s);
  add('certification/mock/?level=A1&test=1','speaking model',id,'@model/'+id+'\n'+m.spM.trim());
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    const p=await b.newPage(), rows=[], summary={};
    for (const [page,items] of Object.entries(groups)) {
      await p.goto(base+page+(page.includes('?')?'':'/'));
      rows.push(...await p.evaluate(async items=>{
        const player=await import('/German-Pocket-Teacher/js/study-audio.js');
        const native=(await import('/German-Pocket-Teacher/js/native-word-index.js')).nativeWords;
        return items.map(x=>{
          const cue=slow=>player.resolveAudio(x.text,x.lang,slow);
          const n=x.lang==='de'&&native[x.text];
          return {...x,normal:cue(false),slow:cue(true),native:n&&!n.external?n.file:null};
        });
      },items));
    }
    let failed=0;
    for(const r of rows){
      const s=summary[r.area]??={count:0,missing:0,paired:0};
      s.count++;
      if(!r.normal||!r.slow){s.missing++;if(!r.optional)failed++}
      else if(!r.slow[0][3])s.paired++;
    }
    fs.writeFileSync('audio-routes.json',JSON.stringify({summary,rows}));
    console.table(summary);
    if(failed)throw Error(failed+' required audio lookups failed');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
