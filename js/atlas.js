import {stopGerman,speakOnSite} from './voice-v182.js';
import {hasStudyClip} from './study-audio.js';
import {$,h,data,params,level,levels,activeLevel,get,set,listen,listenEnglish,sectionHead,message} from './core.js';

const host=$('#app');
const localDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const statKey='atlas:daily:'+localDay();
const cardKey=id=>'atlas:card:'+id;
const now=()=>Date.now();
const ONE_DAY=86400000;
const escape=x=>h(x??'');
const pref=l=>levels.includes(l)?l:activeLevel();
const nav='<div class="atlas-trail" aria-label="Learning studios"><a href="/German-Pocket-Teacher/domains/">Domain academy</a><a href="/German-Pocket-Teacher/mission/">Mission control</a><a href="/German-Pocket-Teacher/sentences/">Sentence observatory</a><a href="/German-Pocket-Teacher/review/">Memory lab</a><a href="/German-Pocket-Teacher/dictation/">Dictation studio</a><a href="/German-Pocket-Teacher/resources/">Backup progress</a></div>';

function parseCards(domains){
 const cards=[];
 for(const d of domains){
  d.sentences.forEach(s=>cards.push({id:'s:'+s.id,level:d.level,domain:d.title,domainId:d.id,kind:'sentence',de:s.de,en:s.en}));
  d.glossary.forEach((s,i)=>cards.push({id:'v:'+d.id+':'+i,level:d.level,domain:d.title,domainId:d.id,kind:'vocabulary',de:s.de,en:s.en}));
 }
 return cards;
}
const state=id=>get(cardKey(id),null);
const reviewedToday=()=>{const v=get(statKey,[]);return Array.isArray(v)?v:[]};

export function intervalFor(prev,grade,t=Date.now()){
 const repetitions=Number(prev?.repetitions)||0, interval=Number(prev?.interval)||0;
 const ease=Math.max(1.3,Math.min(3.0,Number(prev?.ease)||2.3));
 let days,reps,nextEase=ease;
 switch(grade){
  case 'again':days=10/1440;reps=0;nextEase=Math.max(1.3,ease-.18);break;
  case 'hard':days=Math.max(1,Math.round(interval*1.2));reps=repetitions+1;nextEase=Math.max(1.3,ease-.1);break;
  case 'easy':days=repetitions===0?4:Math.max(4,Math.round(interval*(ease+.35)));reps=repetitions+1;nextEase=Math.min(3,ease+.12);break;
  default:days=repetitions===0?1:repetitions===1?3:Math.max(3,Math.round(interval*ease));reps=repetitions+1;break;
 }
 return {interval:days,repetitions:reps,ease:nextEase,due:t+Math.round(days*ONE_DAY),last:t,grade};
}
function dueStats(cards){const t=now();let due=0,known=0,newCount=0;
 for(const c of cards){const r=state(c.id);if(!r||!Number.isFinite(r.due))newCount++;else {known++;if(r.due<=t)due++}}
 return {due,known,newCount};
}
function selection(cards,l,k){const filtered=cards.filter(c=>c.level===l&&(k==='all'||c.kind===k));
 const due=[],fresh=[],future=[];
 filtered.forEach(c=>{const s=state(c.id);if(s?.due<=now())due.push(c);else if(!s?.due)fresh.push(c);else future.push(c)});
 due.sort((a,b)=>(state(a.id).due-state(b.id).due));
 return {queue:[...due.slice(0,18),...fresh.slice(0,Math.max(0,18-due.length))],due:due.length,newCount:fresh.length,scheduled:future.length};
}

export async function review(){
 const domains=(await data('domains-v14')).domains,cards=parseCards(domains);
 let l=pref(params.get('level')),kind='all',direction='en',queue=[],pointer=0,revealed=false,grades=0,completed=false;
 const total=dueStats(cards);
 host.innerHTML=sectionHead('SPACED REVIEW','Remember what matters','A private spaced-review lab using real domain sentences and vocabulary placements. Reveal the answer first, then rate your recall.')+nav+
 '<section class="atlas-metrics" aria-label="Memory lab overview"><article class="atlas-metric"><span>Cards in academy</span><strong>'+cards.length.toLocaleString('en')+'</strong><small>sentence + focus vocabulary placements</small></article><article class="atlas-metric"><span>Seen before</span><strong>'+total.known+'</strong><small>scheduled for retrieval</small></article><article class="atlas-metric"><span>Due now</span><strong>'+total.due+'</strong><small>across all levels</small></article><article class="atlas-metric"><span>Reviewed today</span><strong id="atlasToday">'+reviewedToday().length+'</strong><small>distinct cards practised</small></article></section>'+
 '<div class="paper atlas-shell"><div class="atlas-controls"><label class="field">CEFR level<select id="atlasLevel">'+levels.map(x=>'<option '+(x===l?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label class="field">Card type<select id="atlasKind"><option value="all">All content</option><option value="sentence">Sentences</option><option value="vocabulary">Vocabulary</option></select></label><label class="field">Recall direction<select id="atlasDirection"><option value="en">English → German</option><option value="de">German → English</option></select></label></div><div class="atlas-queueinfo" id="atlasQueueInfo" role="status"></div><div id="atlasCard"></div><p class="fine">Scheduling is a local study aid, not an automated measure of CEFR mastery. Your review history stays on this device and is included in progress backup.</p></div>';
 const cardRoot=$('#atlasCard'),info=$('#atlasQueueInfo');
 function rebuild(){const s=selection(cards,l,kind);queue=s.queue;pointer=0;revealed=false;grades=0;completed=false;info.textContent=s.due+' due · '+s.newCount+' new · '+s.scheduled+' scheduled later · up to 18 per session';draw()}
 function draw(){
  if(!queue.length||pointer>=queue.length){completed=true;cardRoot.innerHTML='<div class="atlas-finished"><span class="atlas-orb-icon">✓</span><h2>Session complete</h2><p>You practised '+grades+' card'+(grades===1?'':'s')+'. Come back when the next reviews become due, or change your level to practise more.</p><div class="actions" style="justify-content:center"><button class="primary" type="button" id="atlasRestart">Check next cards</button><a class="button" href="/German-Pocket-Teacher/domains/?level='+encodeURIComponent(l)+'">Explore '+l+' domains</a></div></div>';$('#atlasRestart').onclick=rebuild;return}
  const c=queue[pointer];const prompt=direction==='en'?c.en:c.de;const answer=direction==='en'?c.de:c.en;
  cardRoot.innerHTML='<article class="atlas-flash" aria-label="Study flashcard"><div class="atlas-flash-top"><span class="atlas-label">'+(state(c.id)?'REVIEW':'NEW')+' · '+c.level+' · '+c.kind+'</span><span>'+(pointer+1)+' / '+queue.length+'</span></div><p class="atlas-topic">'+escape(c.domain)+'</p><div class="atlas-flash-prompt" '+(direction==='de'?'lang="de"':'')+'>'+escape(prompt)+'</div>'+
   '<div id="atlasSolution" class="atlas-solution" '+(revealed?'':'hidden')+'><p>YOUR TARGET</p><strong '+(direction==='en'?'lang="de"':'')+'>'+escape(answer)+'</strong><div class="actions">'+listen(c.de,'Hear German')+listenEnglish(c.en,'Hear English')+'<a class="textlink" href="/German-Pocket-Teacher/domains/?level='+c.level+'&domain='+encodeURIComponent(c.domainId)+'">Study in context ↗</a></div></div>'+
   (!revealed?'<button type="button" class="primary atlas-reveal" id="atlasReveal">Reveal answer <kbd>Space</kbd></button>':'<div class="atlas-grading"><p>How accurately did you recall it?</p><div class="atlas-grade-row"><button type="button" data-grade="again">Again <kbd>1</kbd></button><button type="button" data-grade="hard">Hard <kbd>2</kbd></button><button type="button" data-grade="good" class="primary">Good <kbd>3</kbd></button><button type="button" data-grade="easy">Easy <kbd>4</kbd></button></div></div>')+'</article>';
  $('#atlasReveal')?.addEventListener('click',()=>{revealed=true;draw()});
  cardRoot.querySelectorAll('[data-grade]').forEach(b=>b.addEventListener('click',()=>rate(b.dataset.grade)));
 }
 function rate(grade){if(!revealed||completed)return;const c=queue[pointer];const next=intervalFor(state(c.id),grade);if(!set(cardKey(c.id),next)){message('Could not save this review. Check browser storage.');return}
  const completedToday=reviewedToday();if(!completedToday.includes(c.id))set(statKey,[...completedToday,c.id]);$('#atlasToday').textContent=reviewedToday().length;
  grades++;pointer++;revealed=false;draw()
 }
 $('#atlasLevel').onchange=e=>{l=pref(e.target.value);rebuild()};$('#atlasKind').onchange=e=>{kind=e.target.value;rebuild()};$('#atlasDirection').onchange=e=>{direction=e.target.value;revealed=false;draw()};
 const keydown=e=>{if(!document.body.contains(cardRoot))return;if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable="true"]'))return;if(!revealed&&e.code==='Space'){e.preventDefault();revealed=true;draw()}else if(revealed&&/^[1-4]$/.test(e.key)){e.preventDefault();rate(['again','hard','good','easy'][Number(e.key)-1])}};
 document.addEventListener('keydown',keydown);window.addEventListener('pagehide',()=>document.removeEventListener('keydown',keydown),{once:true});rebuild();
}

function normal(s){return String(s||'').normalize('NFC').toLocaleLowerCase('de').replace(/[„“”"'.,!?;:()–—]/g,' ').replace(/\s+/g,' ').trim()}
function wordOverlap(user,target){const u=normal(user).split(' ').filter(Boolean),t=normal(target).split(' ').filter(Boolean);if(!t.length)return 0;const pool=[...u];let matched=0;for(const w of t){const at=pool.indexOf(w);if(at>=0){pool.splice(at,1);matched++}}return Math.round(100*matched/t.length)}
export async function dictation(){
 const dataset=(await data('dictation-v13')).prompts;
 const domains=(await data('domains-v14')).domains;
 let l=pref(params.get('level')),d=params.get('domain')||domains.find(x=>x.level===l)?.id||'',index=0;
 host.innerHTML=sectionHead('LISTENING PRACTICE','Dictation studio','Listen to a short German sentence, write what you hear, and check against the exact transcript. Each exercise has German study audio.')+nav+
 '<section class="atlas-metrics"><article class="atlas-metric"><span>Dictation prompts</span><strong>180</strong><small>Five per domain</small></article><article class="atlas-metric"><span>Content levels</span><strong>A1—B2</strong><small>Structured by CEFR orientation</small></article><article class="atlas-metric"><span>Attempts on this device</span><strong id="dictationCount">0</strong><small>Saved separately from grades</small></article></section><div class="paper atlas-shell"><div class="atlas-controls"><label class="field">Level<select id="dictationLevel">'+levels.map(x=>'<option '+(x===l?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label class="field">Learning domain<select id="dictationDomain"></select></label></div><div id="dictationCard"></div><p class="fine">Each dictation can use generated German study audio without an installed voice.  Exact text matching is a transcription exercise, not a CEFR or pronunciation score. Use headphones when possible.</p></div>';
 function chooseDomain(){const group=domains.filter(x=>x.level===l);$('#dictationDomain').innerHTML=group.map(x=>'<option value="'+escape(x.id)+'">'+escape(x.title)+'</option>').join('');if(!group.some(x=>x.id===d))d=group[0].id;$('#dictationDomain').value=d;index=0;draw()}
 function attempts(){const v=get('atlas:dictation:'+d,[]);return Array.isArray(v)?v:[]}
 function draw(){stopGerman();const items=dataset.filter(x=>x.domainId===d),item=items[index];if(!item){$('#dictationCard').innerHTML='<p>No dictation items found.</p>';return}
  const hist=attempts(),prev=hist.find(x=>x.id===item.id);
  $('#dictationCount').textContent=domains.filter(x=>x.level===l).reduce((n,dom)=>{const arr=get('atlas:dictation:'+dom.id,[]);return n+(Array.isArray(arr)?arr.length:0)},0);
  $('#dictationCard').innerHTML='<div class="dictation-top"><span class="atlas-label">SENTENCE '+(index+1)+' / '+items.length+'</span><strong>'+escape(item.domain)+'</strong></div><div class="dictation-listen"><span class="atlas-orb-icon">♫</span><div><h2>Listen and write</h2><p>Replay as often as you need.</p><p class="fine" role="status" data-study-playback-status></p></div><div class="actions">'+(hasStudyClip(item.de)?listen(item.de,'▶ Normal','normal')+listen(item.de,'▶ Slow','slow'):listen(item.de,'▶ Play German audio'))+'</div></div><label class="field">Write the German sentence you hear<textarea id="dictationInput" lang="de" spellcheck="false" rows="3" placeholder="Type the sentence in German…" maxlength="400"></textarea></label><div class="actions"><button class="primary" id="dictationCheck" type="button">Check transcription</button><button type="button" id="dictationReveal">Show model</button></div><div role="status" aria-live="polite" id="dictationFeedback"></div><div class="dictation-nav"><button type="button" id="dictationPrev" '+(index===0?'disabled':'')+'>← Previous</button><button type="button" id="dictationNext" '+(index===items.length-1?'disabled':'')+'>Next sentence →</button></div>';
  if(prev?.draft)$('#dictationInput').value=prev.draft;
  const field=$('#dictationInput'),feedback=$('#dictationFeedback');
  const reveal=(submitted)=>{const typed=field.value.trim();const ok=normal(typed)===normal(item.de);const coverage=wordOverlap(typed,item.de);
    feedback.innerHTML='<div class="atlas-feedback"><h3>'+(submitted?(ok?'Exact match':'Transcription checked'):'Model revealed')+'</h3>'+(submitted?'<p>Word overlap: '+coverage+'%. This simple comparison ignores punctuation and capitalization but retains German spelling differences.</p>':'<p>Use the model for self-review. No attempt has been recorded.</p>')+'<p lang="de"><b>Model:</b> '+escape(item.de)+'</p><p><b>Meaning:</b> '+escape(item.en)+'</p>'+
    (hasStudyClip(item.en,'en')?'<div class="actions" role="group" aria-label="English meaning playback"><button type="button" class="listen" data-dictation-en="normal">English · Normal</button><button type="button" class="listen" data-dictation-en="slow">English · Slow</button></div><p class="fine" role="status" id="dictationEnglishStatus"></p>':'')+'</div>';
    feedback.querySelectorAll('[data-dictation-en]').forEach(b=>{b.onclick=()=>speakOnSite(item.en,'en',{slow:b.dataset.dictationEn==='slow',onStatus:m=>{const out=feedback.querySelector('#dictationEnglishStatus');if(out)out.textContent=m}})});
  };
  $('#dictationCheck').onclick=()=>{const draft=field.value.trim();if(!draft){feedback.textContent='Write what you heard before checking the answer.';field.focus();return}
   const arr=attempts();if(!Array.isArray(arr)){feedback.textContent='Invalid local progress data. Try a new browser session.';return}
   const record={id:item.id,draft,exact:normal(draft)===normal(item.de),coverage:wordOverlap(draft,item.de),time:Date.now()};
   const updated=[...arr.filter(x=>x.id!==item.id),record];if(!set('atlas:dictation:'+d,updated)){feedback.textContent='Unable to save the transcription.';return}
   reveal(true);$('#dictationCount').textContent=domains.filter(x=>x.level===l).reduce((n,dom)=>{const a=get('atlas:dictation:'+dom.id,[]);return n+(Array.isArray(a)?a.length:0)},0);
  };
  $('#dictationReveal').onclick=()=>reveal(false);$('#dictationPrev').onclick=()=>{index=Math.max(0,index-1);draw()};$('#dictationNext').onclick=()=>{index=Math.min(items.length-1,index+1);draw()};
 }
 $('#dictationLevel').onchange=e=>{l=pref(e.target.value);d='';chooseDomain()};$('#dictationDomain').onchange=e=>{d=e.target.value;index=0;draw()};chooseDomain();
}
