import {stopGerman,speakOnSite} from './voice-v182.js';
import {hasStudyClip} from './study-audio.js';
import {$,h,data,params,level,levels,activeLevel,get,set,listen,listenEnglish,sectionHead,message} from './core.js';

const host=$('#app');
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
export async function review(){
  const compact=document.body.dataset.cardSource==="topics"
    ?await import("./card-resources.js?v=1").catch(()=>null):null;
  const [{domains},{studio}]=await Promise.all([
    compact?.pack||data("domains-v14"),
    import("./card-studio.js?v=2").catch(()=>import("./card-studio.js?v=2&retry=1"))
  ]);
  studio({entries:parseCards(domains),schedule:intervalFor,topic:true});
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
