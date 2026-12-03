export const SOURCE='https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/de/de_50k.txt';
export const EXPECTED=50000, MAX_BYTES=2_000_000;
export const exactKey=s=>String(s).normalize('NFC').trim().toLocaleLowerCase('de');
export const searchKey=s=>exactKey(s).replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue').replaceAll('ß','ss');
export function parseFrequency(text,expected=EXPECTED){
 if(typeof text!=='string'||text.length>MAX_BYTES)throw Error('Invalid or oversized source file.');
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);if(lines.length!==expected)throw Error(`Expected ${expected.toLocaleString('en')} rows; found ${lines.length.toLocaleString('en')}.`);
 let last=Infinity;const seen=new Set();return lines.map((line,i)=>{const m=/^(\S+)\s+(\d+)$/.exec(line.trim());if(!m||m[1].length>180||/[\p{Cc}]/u.test(m[1]))throw Error(`Invalid row ${i+1}.`);const n=Number(m[2]);if(!Number.isSafeInteger(n)||n<=0||n>last||seen.has(m[1]))throw Error(`Invalid rank, duplicate token or frequency at row ${i+1}.`);last=n;seen.add(m[1]);return {word:m[1],count:n,rank:i+1};});
}
export function buildMatches(entries){const map=new Map();for(const e of entries){if(!e.en||e.kind!=='word')continue;const keys=new Set([exactKey(e.de),exactKey(e.de).replace(/^(der|die|das)\s+/,'')]);for(const key of keys){if(!key||/\s/.test(key))continue;const a=map.get(key)||[];a.push(e);map.set(key,a);}}return map;}
export function prepare(rows,matches){return rows.map(row=>({...row,search:searchKey(row.word),matches:matches.get(exactKey(row.word))||[]}));}
export function filterRows(rows,{query='',limit=50000,matched=false,letters=false}={}){const q=searchKey(query);return rows.filter(r=>r.rank<=limit&&(!matched||r.matches.length)&&(!letters||/^\p{L}[\p{L}\p{M}’-]*$/u.test(r.word))&&(!q||r.search.includes(q)||r.matches.some(e=>searchKey(e.en).includes(q))));}
