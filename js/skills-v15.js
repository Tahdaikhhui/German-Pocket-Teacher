import {$,h,data,params,level,levels,activeLevel,get,set,linkGermanWords,listen,icon} from './core.js';
import {mountRecorder} from './recorder-v15.js';
const app=$('#app');
const store=(id,type)=>get('skill-answer:'+id+':'+type,null);
const done=(id,type)=>type==='reading'||type==='listening'?!!store(id,type):get('skills-v15:'+id+':'+type,false)===true;
const audioWidget=(manifest,txt,label)=>`<div class="studio-audio"><div class="studio-audio-head"><span>${icon('headphones',17)} ${h(label)}</span><small>German audio where available</small></div>${listen(txt,'Play German','normal')+listen(txt,'Slow','slow')}</div>`;
function question(q,type,id){const saved=store(id,type),savedIdx=saved?.answer;
 return `<fieldset class="skill-question" data-question="${type}"><legend>${h(q.prompt)}</legend><p class="fine">Choose an answer, then press <strong>Check answer</strong>.</p>
 <div class="skill-choices">${q.options.map((o,i)=>`<label class="skill-choice"><input type="radio" name="${type}-${h(id)}" value="${i}" ${savedIdx===i?'checked ':''}${saved?'disabled':''}><span>${h(o)}</span></label>`).join('')}</div>
 <div class="actions"><button type="button" class="primary skill-check" data-check="${type}" disabled>${saved?'Answer checked':'Check answer'}</button>${saved?`<button type="button" data-retry="${type}">Try again</button>`:''}</div>
 <p role="status" class="skill-feedback" data-feedback="${type}" aria-live="polite">${saved?feedbackText(q,savedIdx):'Answer not yet submitted.'}</p></fieldset>`}
function feedbackText(q,idx){const v=q.options[idx];return (v===q.answer?'Correct. ':'Not quite. Correct answer: '+q.answer+'. ')+(q.explanation||'')}
function skillProgress(id){return ['reading','listening','writing','speaking'].filter(x=>done(id,x)).length}
function updateTiles(id){const n=skillProgress(id);const el=$('#skillProgressText');if(el)el.textContent=n+' of 4 skill checkpoints saved.';
 for(const k of ['reading','listening','writing','speaking']){
  const target=$('[data-stage-pill="'+k+'"]');if(target){target.classList.toggle('is-done',done(id,k));target.textContent=(done(id,k)?'✓ ':'')+k[0].toUpperCase()+k.slice(1)}
 }
 const overall=$('#skillAllDone');if(overall)overall.hidden=n!==4;
}
export async function skills(){
 const all=await data('deep-skills'),manifest={};
 const l=level(params.get('level')||activeLevel()),rows=all.filter(x=>x.level===l);
 const initial=rows.findIndex(x=>x.id===params.get('scenario'));
 const last=get('skills-v15:last:'+l,0);
 let index=initial>=0?initial:(Number.isInteger(last)&&last>=0&&last<rows.length?last:0),release=()=>{};
 const levelsNav='<nav class="leveltabs" aria-label="Choose a level">'+levels.map(x=>`<a href="/German-Pocket-Teacher/skills/?level=${x}" ${l===x?'aria-current="page"':''}>${x}</a>`).join('')+'</nav>';
 const quick='<nav class="v10-quicklinks" aria-label="Skill libraries">'+[['Reading Library','reading'],['Listening Studio','listening'],['Writing Academy','writing'],['Speaking Studio','speaking'],['Domains','domains']].map(([name,path])=>`<a href="/German-Pocket-Teacher/${path}/?level=${l}">${name}</a>`).join('')+'</nav>';
 app.innerHTML=`<section class="studio-hero"><p class="eyebrow">FOUR SKILLS · ONE LEARNING PATH</p><h1>Train German in context.</h1><p>Read, hear, write and speak within the same story. Every scenario has checked answers and a clear next step. Audio plays where a clip is available.</p><div class="studio-hero-stats"><span>${l} level</span><span>${rows.length} scenarios</span><span>Private local progress</span></div></section>${levelsNav}${quick}
 <div class="paper studio-toolbar"><label for="skillScenario">Choose a scenario<select id="skillScenario">${rows.map((x,i)=>`<option value="${i}">${i+1}. ${h(x.title)}</option>`).join('')}</select></label><div><span class="fine" id="skillScenarioCount"></span></div></div><div id="skillBody" tabindex="-1"></div>`;
 function goto(n){if(!Number.isInteger(n)||n<0||n>=rows.length)return;release();index=n;set('skills-v15:last:'+l,index);history.replaceState(null,'','/German-Pocket-Teacher/skills/?level='+l+'&scenario='+encodeURIComponent(rows[index].id));render();$('#skillBody').scrollIntoView({block:'start',behavior:'auto'});$('#skillBody').focus({preventScroll:true})}
 function bindQuestion(x,type){const box=$('[data-question="'+type+'"]'),q=type==='reading'?x.readingQuestion:x.listeningQuestion;
  const button=box.querySelector('[data-check]');const selected=()=>box.querySelector('input[type=radio]:checked');
  box.querySelectorAll('input').forEach(r=>r.onchange=()=>{button.disabled=false;box.querySelector('[data-feedback]').textContent='Answer selected. Press Check answer to submit.'});
  button.onclick=()=>{const r=selected();if(!r){box.querySelector('[data-feedback]').textContent='Please select an answer first.';return}
   const idx=Number(r.value),yes=q.options[idx]===q.answer;if(!set('skill-answer:'+x.id+':'+type,{answer:idx,yes,time:Date.now()})){box.querySelector('[data-feedback]').textContent='Could not save this answer. Check browser storage.';return}
   box.querySelectorAll('input').forEach(k=>k.disabled=true);box.querySelector('[data-feedback]').textContent=feedbackText(q,idx);button.disabled=true;button.textContent='Answer checked';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Try again';retry.dataset.retry=type;button.parentNode.append(retry);retry.onclick=()=>reset();updateTiles(x.id);
  };
  function reset(){set('skill-answer:'+x.id+':'+type,null);box.querySelectorAll('input').forEach(k=>{k.disabled=false;k.checked=false});button.disabled=true;button.textContent='Check answer';box.querySelector('[data-feedback]').textContent='Answer reset. Choose an option and check it.';box.querySelector('[data-retry]')?.remove();updateTiles(x.id)}
  box.querySelector('[data-retry]')?.addEventListener('click',reset);
 }
 function render(){const x=rows[index];$('#skillScenario').value=String(index);$('#skillScenarioCount').textContent='Scenario '+(index+1)+' of '+rows.length;
 const checked=skillProgress(x.id);
 $('#skillBody').innerHTML=`<div class="studio-scenario-head"><div><p class="eyebrow">${l} · SCENARIO ${index+1} / ${rows.length}</p><h2>${h(x.title)}</h2><p id="skillProgressText" class="muted">${checked} of 4 skill checkpoints saved.</p></div><div class="studio-stage-nav" aria-label="Skill checkpoints">${['reading','listening','writing','speaking'].map(k=>`<a href="#studio-${k}" class="studio-pill" data-stage-pill="${k}">${k}</a>`).join('')}</div></div>
 <div class="studio-stack"><section class="paper studio-section" id="studio-reading"><div class="studio-step"><span>01</span><div><p class="eyebrow">READING</p><h3>Understand the story</h3></div></div>
 ${audioWidget(manifest,x.reading,'Read-along passage')}<p lang="de" class="studio-german-text">${linkGermanWords(x.reading)}</p><details><summary>Reveal English translation</summary><p>${h(x.readingEn)}</p></details>${question(x.readingQuestion,'reading',x.id)}</section>
 <section class="paper studio-section" id="studio-listening"><div class="studio-step"><span>02</span><div><p class="eyebrow">LISTENING</p><h3>Listen before looking</h3></div></div>
 ${audioWidget(manifest,x.listening,'Listening dialogue')}<p class="fine">Play the German recording, check your answer, then reveal the transcript.</p>${question(x.listeningQuestion,'listening',x.id)}<details><summary>German transcript and English meaning</summary><p lang="de">${linkGermanWords(x.listening)}</p><p>${h(x.listeningEn)}</p></details></section>
 <section class="paper studio-section" id="studio-writing"><div class="studio-step"><span>03</span><div><p class="eyebrow">WRITING</p><h3>Use the language</h3></div></div>
 <p>${h(x.writingPrompt)}</p><label for="skillDraft" class="field">Your German response<textarea id="skillDraft" rows="5" maxlength="7000" spellcheck="true" placeholder="Write your German response here…"></textarea></label><div class="studio-draft-meta"><span id="skillWordCount">0 words</span><span id="skillSaveStatus" role="status">Draft saved automatically when possible.</span></div><div class="actions"><button type="button" class="primary" id="skillSaveWriting">Save and mark writing practised</button></div><details class="skill-model"><summary>Compare with a German model and translation</summary><p lang="de">${linkGermanWords(x.writingModel)}</p><p>${h(x.writingModelEn)}</p>${audioWidget(manifest,x.writingModel,'German model response')}</details></section>
 <section class="paper studio-section" id="studio-speaking"><div class="studio-step"><span>04</span><div><p class="eyebrow">SPEAKING</p><h3>Say it aloud</h3></div></div>
 <p>${h(x.speakingPrompt)}</p><div class="studio-phrase"><p lang="de">${linkGermanWords(x.speakingFrame)}</p><p>${h(x.speakingFrameEn)}</p></div>${audioWidget(manifest,x.speakingFrame,'Useful German phrases')}<div id="skillRecorder"></div>
 <div class="actions"><button type="button" class="primary" id="skillCompleteSpeaking">${done(x.id,'speaking')?'Speaking practised ✓':'I practised speaking'}</button></div><p role="status" id="skillSpeakingState" class="fine"></p></section></div>
 <div class="paper studio-finish" id="skillFinish"><div><p class="eyebrow">KEEP LEARNING</p><h3>Finish here, continue here.</h3><p>Completed checkpoints are saved. You can revisit any section later.</p><p id="skillAllDone" ${skillProgress(x.id)===4?'':'hidden'}>✓ All four checkpoints have been recorded for this scenario.</p></div><div class="studio-finish-actions"><button type="button" id="skillPrevBottom" ${index===0?'disabled':''}>← Previous scenario</button><button type="button" class="primary" id="skillNextBottom">${index+1===rows.length?'Back to scenario 1 ↻':'Continue → '+h(rows[index+1].title)}</button></div></div>`;
 const draft=$('#skillDraft'),status=$('#skillSaveStatus');draft.value=get('skill-draft:'+x.id,'')||'';
 function count(){const n=draft.value.trim()?draft.value.trim().split(/\s+/).length:0;$('#skillWordCount').textContent=n+' words';return n}count();
 draft.oninput=()=>{count();status.textContent=set('skill-draft:'+x.id,draft.value)?'Draft saved on this device.':'Could not save the draft.'};
 $('#skillSaveWriting').onclick=()=>{if(count()<5){status.textContent='Write at least five German words before marking this activity practised.';draft.focus();return}
  if(!set('skill-draft:'+x.id,draft.value)||!set('skills-v15:'+x.id+':writing',true)){status.textContent='Could not save this work.';return}
  status.textContent='Writing saved and marked practised ✓';$('#skillSaveWriting').textContent='Writing practised ✓';updateTiles(x.id)};
 $('#skillCompleteSpeaking').onclick=()=>{if(set('skills-v15:'+x.id+':speaking',true)){ $('#skillSpeakingState').textContent='Speaking practise marked complete. This is self-reported, not a pronunciation assessment.';$('#skillCompleteSpeaking').textContent='Speaking practised ✓';updateTiles(x.id)}else $('#skillSpeakingState').textContent='Could not save progress.'};
 const speed=Number(get('skills-v15:speed',1));$('#skillBody').querySelectorAll('audio').forEach(a=>a.playbackRate=speed);
 release=mountRecorder($('#skillRecorder'),x.id);
 bindQuestion(x,'reading');bindQuestion(x,'listening');updateTiles(x.id);
 $('#skillPrevBottom').onclick=()=>goto(index-1);
 $('#skillNextBottom').onclick=()=>goto(index===rows.length-1?0:index+1);
 }
 $('#skillScenario').onchange=e=>goto(Number(e.target.value));
 window.addEventListener('pagehide',()=>release(),{once:true});render();
}
