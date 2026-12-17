// Run with --write after updating a source deck or its audio indexes.
// A normal run checks decoded contents so zlib versions can differ.
const fs=require("node:fs");
const assert=require("node:assert/strict");
const path=require("node:path");
const {gunzipSync,gzipSync}=require("node:zlib");
const file=s=>path.resolve(__dirname,"..",s);
const data=name=>JSON.parse(gunzipSync(fs.readFileSync(file("data/"+name+".json.gz"))));
function table(name) {
  const source=fs.readFileSync(file("js/"+name+".js"),"utf8").trim();
  return JSON.parse(source.slice(source.indexOf("{")).replace(/;$/,""));
}
function emit(name,value){
  const dest=file("data/"+name+".json.gz");
  if(process.argv.includes("--write"))
    fs.writeFileSync(dest,gzipSync(JSON.stringify(value),{level:9}));
  assert.deepEqual(data(name),value,"Rebuild "+name+" with --write");
  console.log(name,fs.statSync(dest).size,"bytes");
}

// Keep all German lookup candidates used by resolveAudio, including pairs,
// quotations and clauses. Preserve the original precedence between indexes.
function audioFor(rows,topic){
  const keys={de:new Set(),en:new Set()};
  function add(text,lang){
    if(!text)return;
    const k=text.normalize("NFC").trim();
    keys[lang].add(k);
    if(lang!=="de")return;
    if(topic){
      const pair=k.split(/(?<=[.!?]) +/u);
      if(pair.length===2)pair.forEach(x=>keys.de.add(x));
    }
    const quote=k.match(/^([^„]+:) „([^“]+)“$/u);
    if(quote){keys.de.add(quote[1]);keys.de.add(quote[2]);}
    else if(k.includes(", und ")){
      const i=k.indexOf(", und ");
      keys.de.add(k.slice(0,i)+".");keys.de.add(k.slice(i+2));
    }
  }
  for(const row of rows){
    for(const x of [row,row.example]){
      if(!x)continue;
      add(x.audioText,"de");add(x.de,"de");add(x.en,"en");
    }
  }
  const {core,recordings}=data("speech-map");
  const original=table("study-audio-index"),neural=table("neural-audio-index");
  const scenes=table("academy-clips"), examples=topic?{}:data("usage31");
  const studio=topic?{...core,...table("sound-domain"),...table("sound-gym"),...table("sound-pattern")}:core;
  const keep=(dict,lang)=>Object.fromEntries(Object.entries(dict).filter(([k])=>keys[lang].has(k)));
  const both=fn=>Object.fromEntries(["de","en"].map(l=>[l,keep(fn(l),l)]));
  return {
    scenes:both(l=>({...examples[l],...scenes[l]})),
    studio:keep(studio,"de"),
    extra:both(l=>recordings[l]),
    clips:both(l=>original[l]),
    neuralClips:both(l=>neural[l])
  };
}

// Store repeated clauses as references to the exact published text in
// that domain. Keep all punctuation, whitespace and irregular rows.
function compact(d) {
  const base=d.sentences.filter(s=>!s.id.includes("-v14-"));
  function pack(language){
    const strings=base.map(s=>s[language]);
    const ids=new Map(strings.map((s,i)=>[s,i]));
    const pattern=new RegExp(strings.slice().sort((a,b)=>b.length-a.length)
      .map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"gu");
    return text=>{
      if(ids.has(text))return [ids.get(text)];
      const parts=[];
      let pos=0;
      for(const match of text.matchAll(pattern)){
        if(pos!==match.index)parts.push(text.slice(pos,match.index));
        parts.push(ids.get(match[0]));
        pos=match.index+match[0].length;
      }
      if(pos<text.length)parts.push(text.slice(pos));
      return parts;
    };
  }
  const de=pack("de"),en=pack("en");
  return {id:d.id,title:d.title,level:d.level,glossary:d.glossary,
    text:base.map(s=>[s.de,s.en]),
    ids:d.sentences.map(s=>{
      assert(s.id.startsWith(d.id+"-"));
      return s.id.slice(d.id.length+1);
    }),
    rows:d.sentences.map(s=>{
      const a=de(s.de),b=en(s.en);
      // When both languages join the same rows, one list suffices.
      return a.length===b.length && a.every((token,i)=>token===b[i])?a:[a,b];
    })};
}
const domains=data("domains-v14").domains;
const topics=domains.flatMap(d=>[...d.sentences,...d.glossary]);
const words=[...data("lexicon.v2").entries,...data("reference.v2").sentences,
  ...data("lessons.v2").units.flatMap(u=>u.vocabulary)];
emit("topic-cards-v1",{format:1,audio:audioFor(topics,true),domains:domains.map(compact)});
emit("word-cues-v1",{format:1,audio:audioFor(words,false)});
