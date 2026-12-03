import {clips} from './study-audio-index.js';

let context, player, generation=0, current;
const assetRoot=new URL('../assets/study-audio/',import.meta.url);
const Context=()=>globalThis.AudioContext||globalThis.webkitAudioContext;
const cueFor=(text,lang)=>{const bank=clips[lang],key=String(text??'').trim();return bank&&Object.hasOwn(bank,key)?bank[key]:null};
export function hasStudyClip(text,lang='de'){return Boolean(Context()&&cueFor(text,lang));}
export function stopStudyAudio(){
 generation++;
 if(player){try{player.stop()}catch{}player=null;}
}
export function playStudyClip(text,lang,{slow=false,onStatus=()=>{},onDone=()=>{}}={}) {
 const cue=cueFor(text,lang),Ctx=Context();
 if(!cue||!Ctx)return false;
 stopStudyAudio();
 const run=generation;
 const fail=()=>{if(generation===run){onStatus('Study audio could not play. Tap Play again or read the transcript.','error');onDone(false)}};
 try{
  context??=new Ctx();
  const ready=context.state==='running'?Promise.resolve():context.resume();
  const [file,offset,duration]=cue;
  if(current?.file!==file){
   const data=fetch(new URL(file,assetRoot)).then(r=>{if(!r.ok)throw Error('Audio file unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b));
   current={file,data}; data.catch(()=>{if(current?.data===data)current=undefined});
  }
  onStatus('Loading generated '+(lang==='de'?'German':'English')+' study audio…','loading');
  const expiry=setTimeout(()=>{if(generation===run){fail();stopStudyAudio()}},8000);
  Promise.all([ready,current.data]).then(([,buffer])=>{
   clearTimeout(expiry);
   if(generation!==run)return;
   if(offset<0||duration<=0||offset>=buffer.duration)throw Error('Invalid audio cue');
   const src=context.createBufferSource();src.buffer=buffer;src.playbackRate.value=slow?.82:1;src.connect(context.destination);
   player=src;
   src.onended=()=>{if(generation!==run)return;player=null;onStatus('Playback finished.','done');onDone(true)};
   src.start(0,offset,Math.min(duration,buffer.duration-offset));
   onStatus('Playing generated '+(lang==='de'?'German':'English')+' study audio.','playing');
  }).catch(()=>{clearTimeout(expiry);fail()});
  return true;
 }catch{fail();return false}
}
