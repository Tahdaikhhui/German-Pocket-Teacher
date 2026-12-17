// The word bank and topic cards have distinct IDs and scheduling rules.
// Keep their progress separate, including after a backup restore.
import {get, set, localDay} from "./core.js";

export const ratings = ["again","hard","good","easy"];
export const goal = () => [3,5,10].includes(get("goal")) ? get("goal") : 3;
export const roundKey = source => "atlas:round:v1:"+source;
export const reviewKey = (topic,id) => (topic ? "atlas:card:" : "review:")+id;
export const markKey = (topic,id) => (topic ? "atlas:mark:" : "save:")+id;
export const state = (topic,id) => get(reviewKey(topic,id),{});
export const missed = s => s.missed===true || s.grade==="again";
export const seen = s => Number.isFinite(s.due) && (s.box>0 || Number.isFinite(s.interval));
export const due = (s,t=Date.now()) => seen(s) && s.due<=t;
const report = day => "atlas:daily:"+day;
const daily = day => get(report(day),[]);

export function today() {
  const day=localDay(),prefix="pocket2:event:"+day+":card:";
  let words=0;
  try {for(const k of Object.keys(localStorage)) if(k.startsWith(prefix)) words++;}
  catch { /* Browser storage is optional. */ }
  return words+new Set(daily(day).filter(id=>typeof id==="string")).size;
}

export function totals(){
  const t=Date.now(), result={words:0,topics:0,saved:0,seen:0,missed:0};
  try {
    for(const raw of Object.keys(localStorage)){
      if(!raw.startsWith("pocket2:")) continue;
      const k=raw.slice(8);
      if(k.startsWith("save:")||k.startsWith("atlas:mark:")){
        if(get(k)===true)result.saved++;
      }else if(k.startsWith("review:")||k.startsWith("atlas:card:")){
        const s=get(k,{});
        if(!seen(s))continue;
        result.seen++;
        if(missed(s))result.missed++;
        if(due(s,t))result[k.startsWith("review:")?"words":"topics"]++;
      }
    }
  }catch { /* Leave the study links usable. */ }
  return result;
}

export function intervalText(time,now=Date.now()){
  const mins=Math.ceil((time-now)/60000);
  if(mins<1)return "Due now";
  if(mins<60)return mins+" min";
  if(mins<1440)return Math.ceil(mins/60)+" hr";
  const days=Math.round(mins/1440);
  return days===1?"1 day":days+" days";
}

// Read the exact saved value before writing. A second tab can practise the
// same word, and a stale view must not undo a newer review.
export function snapshot(key) {
  try {return localStorage.getItem("pocket2:"+key);}
  catch {return undefined;}
}
export function markReview(topic,id,before,next){
  const key=reviewKey(topic,id);
  if(before===undefined) return {error:"Storage is unavailable. You can skip this card without a rating."};
  if(snapshot(key)!==before)return {error:"This card changed in another tab. Reload to see the latest review."};
  const day=localDay(), stat=topic?report(day):"event:"+day+":card:"+id;
  const prior=snapshot(stat);
  if(!set(key,next))return {error:"Review not saved. Retry after checking storage or skip this card."};
  const logged=set(stat,topic?[...new Set([...daily(day),id])]:true);
  return {key,before,after:JSON.stringify(next),stat,prior,logged,updated:snapshot(stat),id,topic};
}

function restore(key,value) {
  if(value===null)localStorage.removeItem("pocket2:"+key);
  else localStorage.setItem("pocket2:"+key,value);
}

export function undoReview(last){
  if(!last || snapshot(last.key)!==last.after)return false;
  try {restore(last.key,last.before);}
  catch {return false;}
  if(last.logged && snapshot(last.stat)===last.updated){
    try {restore(last.stat,last.prior);}
    catch {return "partial";}
  }
  return true;
}

// Store only references to published material. Never load text or destinations
// supplied by a restored progress file.
export function resume(source){
  const v=get(roundKey(source),{});
  if(v.day!==localDay() || !Array.isArray(v.ids) || !Array.isArray(v.results) ||
    v.ids.length<1 || v.ids.length>18 || v.results.length>=v.ids.length ||
    !v.ids.every(k=>typeof k==="string") || new Set(v.ids).size!==v.ids.length ||
    !v.results.every(k=>ratings.includes(k)||k==="skip"))return null;
  return v;
}

export function sessionLink(){
  const words=resume("words"),topics=resume("topics");
  if(!words&&!topics)return null;
  const v=words && (!topics || words.at>=topics.at) ? words:topics;
  return {path:v===words?"practice/":"review/",left:v.ids.length-v.results.length};
}
