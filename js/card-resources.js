// The deck and the audio player share one download. All other pages use
// their regular curriculum and audio indexes.
import {pagesFetch} from "./pages-data.js";
const topic=document.body.dataset.cardSource==="topics";
const source=topic?"topic-cards-v1":"word-cues-v1";
function expand(d){
  const text=(parts,lang)=>parts.map(token=>
    typeof token==="string"?token:d.text[token][lang]).join("");
  if(!d.rows.length || d.rows.length!==d.ids.length)throw Error("Missing card rows");
  return {id:d.id,title:d.title,level:d.level,glossary:d.glossary,
    sentences:d.rows.map((row,i)=>{
      const split=Array.isArray(row[0]);
      return {id:d.id+"-"+d.ids[i],de:text(split?row[0]:row,0),en:text(split?row[1]:row,1)};
    })};
}
async function load(){
  const r=await pagesFetch("/German-Pocket-Teacher/data/"+source+".json");
  if(!r.ok)throw Error("Card data unavailable");
  const {format,audio,domains}=await r.json();
  if(format!==1 || !audio?.clips?.de || !audio.clips.en || !audio.neuralClips?.de || !audio.neuralClips.en ||
      !audio.studio || !audio.extra?.de || !audio.extra?.en || !audio.scenes?.de ||
      !audio.scenes.en || topic&&!domains?.length)throw Error("Incomplete card data");
  return {audio,domains:topic?domains.map(expand):null};
}
// If a cache, proxy or old static export lacks the compact data, fall back
// to the original full indexes and source curriculum for this visit.
export const pack = await load().catch(()=>null);

// Only the card pages route these two index imports here. A different
// query on the fallback URLs bypasses those exact import-map entries.
export const {clips,neuralClips} = pack?.audio || Object.assign({},
  ...await Promise.all([
    import("./study-audio-index.js?full=1"),
    import("./neural-audio-index.js?v=verified-slow-dec13&full=1")
  ])
);
