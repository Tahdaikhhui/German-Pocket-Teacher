// V19 exam content revision. Do not overwrite older attempts: their keys differ.
export const REVISION='v19';
export const attemptKey=(id,practice=false,revision=REVISION)=>`pocket2:certification:${id}${practice?':practice':''}:${revision}`;
export function readAttempt(id,practice=false,revision=REVISION,storage=globalThis.localStorage){try{const a=JSON.parse(storage.getItem(attemptKey(id,practice,revision))||'null');return a&&a.version===1&&a.id===id&&['running','submitted','expired'].includes(a.status)&&a.answers&&typeof a.answers==='object'&&!Array.isArray(a.answers)?a:null}catch{return null}}
export const submitted=a=>a?.status==='submitted'||a?.status==='expired';
export function scoreFromKeys(keys,answers={}){let r=0,h=0,rt=0,ht=0,missed=[];for(const [id,key] of Object.entries(keys)){const reading=id.startsWith('r-');if(reading)rt++;else ht++;if(answers[id]===key){if(reading)r++;else h++}else missed.push({id,answered:Number.isInteger(answers[id])});}return {reading:r,listening:h,readingTotal:rt,listeningTotal:ht,points:rt&&ht?25*r/rt+25*h/ht:null,missed}}
