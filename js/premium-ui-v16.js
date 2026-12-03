/* V16 · Illustrated learning UI and voice accessibility layer.
   Non-destructive: the existing assessment, lesson and progress logic remains the owner of state. */
import {$,$$,h,path,data,get,speech} from './core.js';
const route=path[0]||'home';
const artBase='/German-Pocket-Teacher/assets/illustrations/';
const routePicture={skills:'classroom',reading:'cafe',listening:'cafe',writing:'online',speaking:'online',domains:'market',courses:'classroom',library:'classroom',mission:'online',sentences:'cafe',review:'classroom',dictation:'online'};
const labelByRoute={lessons:'Illustrated German lesson',skills:'Four-skills studio',reading:'Guided reading',listening:'Listening & understanding',writing:'Writing workshop',speaking:'Speaking practice',domains:'Real-life German',courses:'Your learning path',library:'Vocabulary explorer'};
const escaping=(s)=>h(s);
let observer, audioReverse=null, humanAudio={}, applying=false;
function categoryFor(title=''){
 const t=title.toLowerCase();
 if(/market|shop|supermarkt|food|grocer|essen|kitchen|preis|eat|kaufen|restaurant/.test(t))return 'market';
 if(/writing|work|business|career|email|digital|technology|office|phone|online|future/.test(t))return 'online';
 if(/travel|city|appointment|coffee|cafe|train|transport|family|friend|free time|holiday/.test(t))return 'cafe';
 return routePicture[route]||'classroom';
}
function imageFor(title=''){
 const id=(route==='lessons'&&path[1]||'').toUpperCase();
 if(/^(A1|A2|B1|B2)-\d{2}$/.test(id))return artBase+'lesson-'+encodeURIComponent(id)+'.webp';
 return artBase+categoryFor(title)+'.webp';
}
function heroMarkup(title,subtitle){
 const image=imageFor(title),level=path[1]?.split('-')[0];
 const chips=route==='lessons'?['German + English','Listen and repeat','Check answers']:route==='skills'?['Read','Listen','Write','Speak']:['Learn in context','Clear study steps','Saved progress'];
 const go=route==='lessons'?'<a href="#lessonStart" class="premium-hero-cta">Start this lesson ↓</a><a href="#lessonCheck" class="premium-secondary-cta">Jump to lesson check</a>':
 route==='skills'?'<a href="#studio-reading" class="premium-hero-cta">Start reading ↓</a>':'<a href="#premiumMainContent" class="premium-hero-cta">Explore activities ↓</a>';
 return `<section class="premium-hero-shell" aria-label="Illustrated introduction"><div class="premium-hero-copy"><p class="premium-kicker">${escaping(labelByRoute[route]||'German Pocket Teacher')} ${level?` · ${escaping(level)}`:''}</p><h2>${escaping(title)}</h2>${subtitle?`<p class="premium-subtitle">${escaping(subtitle)}</p>`:''}<div class="premium-chip-row">${chips.map(x=>`<span class="premium-chip">${escaping(x)}</span>`).join('')}</div><div class="premium-hero-actions">${go}</div></div><figure class="premium-hero-art"><img loading="eager" decoding="async" src="${image}" alt="Colorful cartoon illustration introducing ${escaping(title)}"><figcaption>Learn through real-life scenes</figcaption></figure></section>`;
}
function enhanceHero(){
 const app=$('#app');if(!app)return;
 document.body.classList.add('premium-ui-v16');
 const head=app.querySelector('.pagehead');
 if(head&&!head.dataset.v16Hero){
  head.dataset.v16Hero='yes';
  let title=head.querySelector('h1')?.textContent?.trim()||document.title;
  let subtitle=head.querySelector('.lead, p:not(.eyebrow)')?.textContent?.trim()||'';
  head.insertAdjacentHTML('afterend',heroMarkup(title,subtitle));
  const hero=head.nextElementSibling;
  if(route==='lessons'){
   const target=app.querySelector('.learncol .paper'); if(target)target.id='lessonStart';
   const checks=app.querySelector('#checks'); if(checks)checks.closest('.paper').id='lessonCheck';
  }else if(hero){hero.nextElementSibling?.setAttribute('id','premiumMainContent')}
 }
 // The four-skills page builds its own hero, so add an illustration without another title/hero.
 if(route==='skills'){
  const studio=app.querySelector('.studio-hero');
  if(studio&&!studio.querySelector('.premium-skill-image')){
   studio.insertAdjacentHTML('beforeend',`<img class="premium-skill-image" src="${artBase}classroom.webp" alt="Illustrated German language classroom" loading="lazy">`);
  }
 }
}
function enhanceLayout(){
 const app=$('#app');if(!app)return;
 for(const sel of ['.paper','.studio-section','.skill-question','.question','.recorder-v15','.studio-audio','.studio-finish','.pair','.card']){
  $$(sel,app).forEach(el=>{if(!el.classList.contains('premium-surface'))el.classList.add('premium-surface')});
 }
 $$('audio',app).forEach(el=>el.classList.add('premium-audio-player'));
 $$('button',app).forEach(el=>el.classList.add('premium-button-ready'));
}
function addVoiceButtons(){
 const app=$('#app');if(!app)return;
 // An exact transcript-to-file mapping lets a learner choose natural-sounding device TTS
 // instead of always starting with packaged basic synthesizer audio.
 if(audioReverse){
  $$('audio[src],audio source[src]',app).forEach(node=>{
   const audio=node.tagName==='AUDIO'?node:node.closest('audio');if(!audio||audio.dataset.v16Voice==='1')return;
   const raw=audio.getAttribute('src')||audio.querySelector('source')?.getAttribute('src')||'';
   let pathname=raw;
   try{pathname=raw.startsWith('/')?raw.split('?')[0]:new URL(raw,location.href).pathname}catch{}
   const transcript=audioReverse.get(pathname);
   audio.dataset.v16Voice='1';
   if(!transcript)return;
   const controls=document.createElement('div');controls.className='premium-voice-controls';
   controls.innerHTML=`<button type="button" class="premium-neural-button" data-v16-speak="${escaping(transcript)}">▶ Hear German female voice</button><span class="premium-voice-caption">Set up and test an eligible German female device voice in Settings.</span>`;
   audio.pause();audio.replaceWith(controls);
  });
 }
 // Some teaching examples do not have a packaged file. Make them independently playable
 // with the selected German device voice (not a guarantee of offline audio).
 $$('main [lang="de"]',app).forEach(el=>{
  if(el.dataset.v16Speech==='1'||el.closest('button,[data-say],.premium-hero-shell,.premium-voice-controls'))return;
  if(el.querySelector('button,a[data-say],audio'))return;
  const content=el.textContent?.trim()||'';
  if(!content||content.length>360||!el.matches('p,div.pair strong,p.studio-german-text,.studio-phrase p,.domain-sentence-de'))return;
  el.dataset.v16Speech='1';
  el.insertAdjacentHTML('beforeend',` <button type="button" class="premium-inline-listen" data-v16-speak="${escaping(content)}" aria-label="Hear this German text">▶ Hear</button>`);
 });
}
function useHumanClips(){
 const app=$('#app');if(!app)return;
 $$('audio[data-v16-transcript]',app).forEach(audio=>{
  const src=humanAudio[audio.dataset.v16Transcript];
  if(typeof src==='string'&&/^\/assets\/human-voice\/[a-zA-Z0-9/_-]+\.(mp3|ogg|wav)$/.test(src)&&audio.getAttribute('src')!==src){
   audio.src=src;audio.dataset.voiceOrigin='human';
   const note=audio.previousElementSibling?.querySelector('.premium-voice-caption');
   if(note)note.textContent='Human-recorded German audio · locally packaged';
  }
 });
}
function apply(){if(applying)return;applying=true;try{enhanceHero();enhanceLayout();addVoiceButtons();useHumanClips()}finally{applying=false}}
function start(){
 document.body.classList.add('premium-ui-v16');
 apply();
 const app=$('#app');
 if(observer)observer.disconnect();
 if(app){observer=new MutationObserver(()=>apply());observer.observe(app,{childList:true,subtree:true})}
 // Load audio mapping only once; never expose a secret or contact a third-party voice API.
 if(audioReverse===null){data('audio-index-v15').then(manifest=>{
  const reverse=new Map();for(const [phrase,src] of Object.entries(manifest||{})){
   try{const p=src.startsWith('/')?src.split('?')[0]:new URL(src,location.href).pathname;if(!reverse.has(p))reverse.set(p,phrase)}catch{}
  }
  audioReverse=reverse;apply();
 }).catch(()=>{audioReverse=new Map()})}
 data('human-recordings').then(m=>{humanAudio=m&&typeof m==='object'?m:{};apply()}).catch(()=>{});
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-v16-speak]');if(!btn)return;
 speech(btn.dataset.v16Speak);
});
export function initPremiumUI(){start()}
