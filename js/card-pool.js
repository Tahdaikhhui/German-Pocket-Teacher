import {shuffle, norm} from "./core.js";
import {hasOnSiteClip} from "./voice-v182.js";
import {due, seen, missed} from "./card-state.js?v=1";

// Matching a translation alone can merge different senses. Only reuse the
// existing schedule if both sides match the published lesson exactly.
export function wordPool(lex, ref, lessons) {
  const entries=[...lex.entries,...ref.sentences.map(x=>({...x,kind:"sentence"}))];
  const key=x=>JSON.stringify([x.de,x.en]);
  const exact=new Map(lex.entries.map(x=>[key(x),x]));
  const groups=new Map();
  for (const u of lessons.units) {
    const ids=u.vocabulary.map((pair,i)=>{
      let row=exact.get(key(pair));
      if(!row){
        row={...pair,id:"unit-"+u.id+"-"+i,lessonId:u.id,kind:"lesson",level:u.level,topic:u.title};
        entries.push(row);
        exact.set(key(row),row);
      }
      return row.id;
    });
    groups.set(u.id,{title:u.title,ids:[...new Set(ids)]});
  }
  return {entries,groups};
}

export const german=x=>x.audioText||x.de;

export function gap(x) {
  if(!x.example?.de)return null;
  const text=x.example.de, word=x.de;
  const safe=word.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  // Do not turn an inflection, compound or substring into a false example.
  const matches=[...text.matchAll(new RegExp("(^|[^\\p{L}\\p{M}])("+safe+")(?=$|[^\\p{L}\\p{M}])","giu"))];
  if(matches.length!==1)return null;
  const pos=matches[0].index+matches[0][1].length;
  return [text.slice(0,pos),text.slice(pos+word.length)];
}

export function available(x,task) {
  if(task==="listen")return hasOnSiteClip(german(x),"de");
  if(task==="gap")return Boolean(gap(x));
  if(task==="order"){
    const n=x.de.split(/\s+/).length;
    return x.kind==="sentence" && n>=3 && n<=17;
  }
  return true;
}

export function select(pool,options,states,marks,lesson) {
  const {level,deck,task,kind}=options;
  const ready=[],rest=[];
  let t=Date.now(),next=Infinity;
  const rows=deck==="lesson" && lesson?lesson.ids.map(id=>pool.get(id)):pool.values();
  for(const x of rows){
    if(!x || (deck!=="lesson" && level!=="all" && x.level!==level))continue;
    if(kind!=="all" && x.kind!==kind)continue;
    const s=states.get(x.id)||{},active=seen(s),waiting=due(s,t);
    if(deck==="saved"&&!marks.has(x.id) || deck==="missed"&&!missed(s))continue;
    if(deck==="daily" && !active && !x.domain && task!=="order" && ["sentence","lesson"].includes(x.kind))continue;
    if(!available(x,task))continue;
    if(waiting) ready.push(x);
    else if(deck==="due" || deck==="daily" && active){
      if(active)next=Math.min(next,s.due);
    } else rest.push(x);
  }
  ready.sort((a,b)=>states.get(a.id).due-states.get(b.id).due);
  if(deck==="saved"||deck==="missed"){
    rest.sort((a,b)=>(states.get(a.id)?.due||0)-(states.get(b.id)?.due||0));
  }
  // Prefer first exposures in course order. For the broad topic bank,
  // interleave the nine domains instead of starting with a long run of one.
  if(deck==="daily" && rest[0]?.domain){
    const groups=new Map();
    for(const x of rest){
      const key=x.domainId+x.kind;
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(x);
    }
    const mix=[];
    for(let i=0; i<18 && mix.length<18; i++)
      for(const list of groups.values())if(list[i])mix.push(list[i]);
    return {items:[...ready,...mix],next};
  }
  return {items:[...ready,...rest],next};
}

export function alternatives(item,items) {
  const used=new Set([norm(item.en)]);
  const others=items.filter(x=>x.id!==item.id && norm(x.de)!==norm(item.de) &&
    x.level===item.level && x.kind===item.kind);
  const answers=[item.en];
  for(const x of shuffle(others)){
    const k=norm(x.en);
    if(used.has(k))continue;
    used.add(k);answers.push(x.en);
    if(answers.length>=4)break;
  }
  return shuffle(answers);
}
