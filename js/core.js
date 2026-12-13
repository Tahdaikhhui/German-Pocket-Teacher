import {pagesFetch} from './pages-data.js';
import {speakGerman,stopGerman,hasOnSiteClip} from './voice-v182.js';
export const levels = ['A1','A2','B1','B2'];
export const levelNames = {A1:'First steps',A2:'Everyday German',B1:'Independent German',B2:'German in depth'};
export const levelGoals = {A1:'Introduce yourself, ask simple questions and understand the answers.',A2:'Plan a journey, tell a short story and handle everyday arrangements.',B1:'Explain a problem, share an experience and support an opinion.',B2:'Follow a complex argument, weigh evidence and speak with nuance.'};
export const $ = (s,root=document)=>root.querySelector(s);
export const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
export const h = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const norm = s=>String(s??'').normalize('NFKC').toLocaleLowerCase('de').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').trim();
export const params = new URLSearchParams(location.search);
export const level = s=>levels.includes(s)?s:'A1';
export const path = location.pathname.replace(/^\/German-Pocket-Teacher(?=\/|$)/,'').replace(/\/index\.html$/,'/').split('/').filter(Boolean);
export const nfmt = n=>Number(n).toLocaleString('en');
export function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function read(k,fallback){try{const raw=localStorage.getItem(k);if(raw===null)return fallback;const value=JSON.parse(raw);
 if(value===null)return fallback;
 if(fallback!=null&&(typeof value!==typeof fallback||Array.isArray(value)!==Array.isArray(fallback)))return fallback;
 return value}catch{return fallback}}
export function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{message('Your browser could not save this change. Check storage permissions.');return false}}
export const get=(k,d=null)=>read('pocket2:'+k,d);
export const set=(k,v)=>write('pocket2:'+k,v);
export const activeLevel=()=>level(get('level',read('gpt-daily-level','A1')));
export function localList(k){const v=read(k,[]);return Array.isArray(v)?v:[]}
export function legacyFinished(id){return [...localList('gpt-a1-done'),...localList('gpt-guided-completed')].includes(id)}
export const finished=id=>get('lesson:'+id,legacyFinished(id))===true;
export function logEvent(key){set('event:'+localDay()+':'+key,true)}
export function eventsToday(){try{return Object.keys(localStorage).filter(k=>k.startsWith('pocket2:event:'+localDay()+':')).map(k=>k.split(':').slice(3).join(':'))}catch{return []}}
const cache=new Map();
export function data(name){
 if(!cache.has(name)) cache.set(name,pagesFetch('/German-Pocket-Teacher/data/'+name+'.json'+(["reading-v10","academy","listening-v10","foundation-v16","scenarios","catalog.v2"].includes(name)?"?v=academy31":"")).then(r=>{if(!r.ok)throw Error('Data unavailable');return r.json()}).catch(err=>{cache.delete(name);throw err}));
 return cache.get(name)
}
let timer;
export function message(s){const box=$('#status');if(!box)return;box.textContent=s;box.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{box.hidden=true},4500)}
const glyphs={
 home:'<path d="M3 10l9-7 9 7v11h-7v-7h-4v7H3z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4M8 15h2m4 0h2"/>',
 chart:'<path d="M4 20V12m7 8V4m7 16V8" stroke-width="3"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 desk:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11"/>',
 book:'<path d="M3 5c4-1 6-.7 9 1.5 3-2.2 5-2.5 9-1.5v14c-4-1-7-.7-9 1-2-1.7-5-2-9-1zM12 6.5V20"/>',
 cards:'<rect x="6" y="8" width="13" height="13" rx="2"/><path d="M3 16V5a2 2 0 0 1 2-2h10M10 13h5m-5 4h3"/>',
 volume:'<path d="m3 9 4 0 5-4v14l-5-4H3zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
 pen:'<path d="m4 16 12-12 4 4L8 20l-5 1zM14 6l4 4"/>',
 flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 sound:'<path d="M3 11v2m4-6v10m5-14v18m5-14v10m4-6v2"/>',
 cup:'<path d="M4 8h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2"/>',
 goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 moon:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z"/>',settings:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>', check:'<path d="m4 12 5 5L20 6"/>', down:'<path d="m6 9 6 6 6-6"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',headphones:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',play:'<path fill="currentColor" stroke="none" d="m7 4 13 8-13 8z"/>',layers:'<path d="m12 3 10 6-10 6L2 9zm-9 11 9 5 9-5m-18 4 9 5 9-5"/>',map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'
};
export const icon=(name,size=20)=>'<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(glyphs[name]||'')+'</svg>';
export const listen=(s,label='Listen',pace='')=>!hasOnSiteClip(s)?'<span class="fine textonly">Text only</span>':'<button type="button" class="listen" data-say="'+h(s)+'" '+(pace?'data-speech-pace="'+h(pace)+'" ':'')+'aria-label="'+h(path[0]==='dictation'||path[0]==='gym'||path[0]==='skills'||path[0]==='workshop'||path[0]==='lessons'&&pace?label:label+': '+s)+'">'+icon('volume',16)+' '+h(label)+'</button>';
export const listenEnglish=(s,label='Hear English')=>!hasOnSiteClip(s,'en')?'':'<button type="button" class="listen" data-say-en="'+h(s)+'" aria-label="'+h(label+': '+s)+'">'+icon('volume',16)+' '+h(label)+'</button>';
export const speakPair=x=>{const phrase=String(x.de||'');const linked=phrase.trim().split(/\s+/).length>4?linkGermanWords(phrase):'<a class="german-term" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(phrase)+'" title="Look up this German expression">'+h(phrase)+'</a>';return '<div class="pair"><div><strong lang="de">'+linked+'</strong><div class="muted">'+h(x.en)+'</div></div>'+listen(phrase)+'</div>'};
// Reading and practice text: each word opens a searchable dictionary entry.
export function linkGermanWords(value){return String(value||'').split(/(\p{L}+[\p{L}\p{M}’'-]*)/u).map((part,i)=>i%2===1?'<a class="german-term token" title="Look up '+h(part)+'" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(part)+'">'+h(part)+'</a>':h(part)).join('')}
export const pill=s=>'<span class="pill">'+h(s)+'</span>';
export const lessonURL=id=>'/German-Pocket-Teacher/lessons/'+encodeURIComponent(id)+'/';
export const courseURL=l=>'/German-Pocket-Teacher/courses/'+level(l)+'/';
export const levelTabs=(l,url)=>'<div class="leveltabs" aria-label="Learning level">'+levels.map(v=>'<a href="'+h(url(v))+'" '+(v===l?'aria-current="page"':'')+'>'+v+'</a>').join('')+'</div>';
export function sectionHead(group,title,desc=''){return '<div class="pagehead"><p class="eyebrow">'+h(group)+'</p><h1>'+h(title)+'</h1>'+(desc?'<p class="lead">'+h(desc)+'</p>':'')+'</div>'}
export function empty(title,desc,link,text){return '<div class="empty"><h3>'+h(title)+'</h3><p>'+h(desc)+'</p>'+(link?'<a class="button" href="'+h(link)+'">'+h(text)+'</a>':'')+'</div>'}
export function shuffle(list){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function speech(text,options={}){
 const report=(msg,status)=>{
  const outputs=options.output?[options.output]:[...document.querySelectorAll('[data-voice-status]')];outputs.forEach(out=>{out.textContent=msg});
  if((status==='error'||status==='unavailable')&&!document.querySelector('.player'))message(msg);
 };
 return speakGerman(text,{slow:options.slow??get('slow',false),allowGenerated:options.allowGenerated,onStatus:report});
}
export function bindQuestions(root,questions,answers={},onAnswer=()=>{}){
 // Choices do not count as submitted until the learner presses Check answer.
 // One handler handles each quiz to avoid listeners disappearing during redraws.
 const selected={};
 root.innerHTML=questions.map((q,i)=>'<fieldset class="question"><legend>'+h(q.prompt)+'</legend><p class="fine question-hint">Select an answer, then check it.</p><div class="choices">'+q.options.map((o,j)=>'<button type="button" data-q="'+i+'" data-a="'+j+'" aria-pressed="false">'+h(o)+'</button>').join('')+'</div><div class="actions answer-actions"><button type="button" class="primary tiny" data-check-q="'+i+'" disabled>Check answer</button></div><p class="feedback" role="status" aria-live="polite"></p></fieldset>').join('');
 const apply=(i,j)=>{
  const q=questions[i],panel=root.children[i];if(!panel)return;
  panel.querySelectorAll('[data-a]').forEach((b,k)=>{b.disabled=true;b.setAttribute('aria-pressed',String(k===j));b.classList.toggle('right',k===q.correct);b.classList.toggle('wrong',k===j&&j!==q.correct)});
  const submit=panel.querySelector('[data-check-q]');submit.disabled=true;submit.textContent='Answer checked';
  panel.querySelector('.feedback').textContent=(j===q.correct?'Correct. ':'Not quite. Correct answer: '+q.options[q.correct]+'. ')+(q.feedback||q.explanation||'')
 };
 Object.entries(answers).forEach(([key,j])=>{const i=Number(key);if(Number.isInteger(i)&&questions[i]&&Number.isInteger(j)&&questions[i].options[j]!==undefined)apply(i,j)});
 root.onclick=e=>{
  const select=e.target.closest('[data-q]');
  if(select&&root.contains(select)&&!select.disabled){
   const i=Number(select.dataset.q),j=Number(select.dataset.a),panel=root.children[i];
   selected[i]=j;panel.querySelectorAll('[data-a]').forEach(b=>{const active=Number(b.dataset.a)===j;b.setAttribute('aria-pressed',String(active));b.classList.toggle('selected-answer',active)});
   panel.querySelector('[data-check-q]').disabled=false;panel.querySelector('.feedback').textContent='Selected. Press Check answer to submit.';return
  }
  const submit=e.target.closest('[data-check-q]');
  if(!submit||!root.contains(submit)||submit.disabled)return;
  const i=Number(submit.dataset.checkQ),j=selected[i];
  if(!Number.isInteger(j))return;
  answers[i]=j;apply(i,j);onAnswer(i,j,answers)
 }
}

// Dictionary lookup uses only stored headwords and attested metadata forms; no guessed stemming.
export function dictionaryForms(entry){
 const strip=s=>norm(s).replace(/^(der|die|das|den|dem|des)\s+/,'');
 const main=norm(entry.de),base=strip(entry.de);
 const values=[entry.plural,...(entry.forms&&typeof entry.forms==='object'?Object.values(entry.forms):[])].flat().filter(v=>typeof v==='string');
 const aliases=values.flatMap(v=>[norm(v),strip(v),...norm(v).split(/\s*[,;/]\s*/),...(entry.pos==="verb"?norm(v).split(" ").filter(s=>s.length>3&&!["sich","mich","dich","haben","sein","sind","wird"].includes(s)):[])]).filter(Boolean);
 return {main,base,aliases:[...new Set(aliases)],en:norm(entry.en),text:norm([entry.de,entry.en,entry.topic,...(entry.tags||[])].join(' '))};
}
export function dictionaryRank(index,query,direction='both'){
 const q=norm(query);if(!q)return 0;
 const german=direction!=='en',english=direction!=='de';
 if(german&&(index.main===q||index.base===q))return 0;
 if(english&&index.en===q)return 1;
 if(german&&index.aliases.includes(q))return 2;
 if(german&&(index.main.startsWith(q)||index.base.startsWith(q)))return 3;
 if(english&&index.en.startsWith(q))return 4;
 if(german&&(index.main.includes(q)||index.base.includes(q)||index.aliases.some(x=>x.includes(q))))return 5;
 if(english&&index.en.includes(q))return 6;
 if(direction==='both'&&index.text.includes(q))return 7;
 return Infinity;
}
