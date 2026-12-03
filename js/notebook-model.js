export const NOTEBOOK_LIMIT=500;
const clean=v=>typeof v==='string'?v.normalize('NFC').trim():'';
const identity=(de,en)=>JSON.stringify([de.toLocaleLowerCase('de'),en.toLowerCase()]);
export function validateNotebook(raw){
 const list=Array.isArray(raw)?raw:[];const result=[],seen=new Set();
 for(const row of list){const de=clean(row?.de),en=clean(row?.en);if(!de||!en||de.length>180||en.length>300||/[\u0000-\u001f]/.test(de+en))continue;const id=identity(de,en);if(seen.has(id))continue;seen.add(id);result.push({de,en,due:Number.isFinite(row.due)&&row.due>=0?row.due:0,box:Number.isInteger(row.box)&&row.box>=0&&row.box<=5?row.box:0});if(result.length===NOTEBOOK_LIMIT)break}return result;
}
export function importNotebook(text,existing=[]){
 const old=validateNotebook(existing);const lines=String(text).split(/\r?\n/).filter(x=>x.trim());const raw=[];let rejected=0;
 for(const line of lines){const fields=line.split('\t');if(fields.length!==2||!validateNotebook([{de:fields[0],en:fields[1]}]).length){rejected++;continue}raw.push({de:fields[0],en:fields[1]})}
 const all=validateNotebook([...old,...raw]);return {rows:all,added:all.length-old.length,rejected,skipped:raw.length-(all.length-old.length)};
}
export function rateNotebook(row,rating,now=Date.now()){
 const box=rating==='again'?0:Math.min(5,row.box+1);return {...row,box,due:now+(rating==='again'?600000:[0,1,3,7,14,30][box]*86400000)};
}
