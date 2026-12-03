import {$,h,data,params,level,levels,activeLevel,get,set,sectionHead,listen,message,localDay,linkGermanWords} from './core.js';

// V13 Mission Control. Five independently checked skill checkpoints from existing published domain data.
// This is practice, not a CEFR examination or automated writing/speaking grade.
const root=$('#app');
const norm=s=>String(s||'').normalize('NFC').toLocaleLowerCase('de').replace(/[„“”"'.,!?;:()–—]/g,' ').replace(/\s+/g,' ').trim();
const key=id=>'mission:'+id;
const emptyState=()=>({step:0,results:{},draft:'',spoken:false,complete:false,startedAt:Date.now(),updatedAt:Date.now()});
const steps=['Decode','Recall','Dictate','Comprehend','Produce'];
const next=(s,n)=>{s.step=Math.max(s.step,n);s.updatedAt=Date.now();return s};
function percent(state){return Math.min(100,Math.round((Math.min(5,state.step)/5)*100))}
function escape(s){return h(s??'')}
function renderResult(label,text){return `<div class="mission-feedback" role="status" aria-live="polite"><b>${escape(label)}</b><p>${escape(text)}</p></div>`}

export async function mission(){
 const all=(await data('domains-v14')).domains;
 const clips=(await data('dictation-v13')).prompts;
 let chosen=all.find(d=>d.id===params.get('domain'))||all.find(d=>d.level===level(params.get('level')||activeLevel()));
 let stage=null;
 root.innerHTML=sectionHead('GUIDED PRACTICE','Mission Control','One focused session combining understanding, recall, listening, reading, writing and speaking. Every checkpoint has an explicit action and saved result.')+
 `<div class="v13-hero-ribbon"><span class="v13-live-dot"></span> FIVE CHECKPOINTS · PRIVATE BY DEFAULT <span class="v13-ribbon-end">NO ACCOUNT REQUIRED</span></div>`+
 `<div class="v13-mission-layout"><section class="paper v13-mission-shell"><div class="v13-controls"><label class="field">Level<select id="missionLevel">${levels.map(l=>`<option${l===chosen.level?' selected':''}>${l}</option>`).join('')}</select></label><label class="field">Study domain<select id="missionDomain"></select></label></div><div class="v13-steps" id="missionSteps" aria-label="Mission progress"></div><div id="missionBody"></div></section><aside class="v13-mission-aside"><span class="v13-overline">YOUR SESSION</span><h2 id="missionTitle"></h2><p id="missionDesc"></p><div class="v13-progress-rail"><div id="missionProgress" style="width:0%"></div></div><strong id="missionPct">0% checkpoints finished</strong><p class="fine">A checkpoint records a practice attempt, not verified mastery. Writing and speaking remain self-reviewed.</p><a class="button" href="/German-Pocket-Teacher/insights/">Open progress observatory →</a><a class="button" href="/German-Pocket-Teacher/domains/">Open full domain academy →</a></aside></div>`;
 const domainSelect=$('#missionDomain'),body=$('#missionBody');
 const read=()=>{const v=get(key(chosen.id),null);return v&&typeof v==='object'&&!Array.isArray(v)&&Number.isInteger(v.step)&&v.step>=0&&v.step<=5?v:emptyState()};
 const save=()=>{if(!set(key(chosen.id),stage)){message('Could not save mission progress. Check browser storage.');return false}return true};
 const sentence=(i)=>chosen.sentences[i];
 const clip=()=>clips.find(x=>x.domainId===chosen.id)||null;
 function pick(){const group=all.filter(x=>x.level===chosen.level);domainSelect.innerHTML=group.map(d=>`<option value="${escape(d.id)}">${escape(d.title)}</option>`).join('');domainSelect.value=chosen.id;stage=read();draw()}
 function update(){
  $('#missionTitle').textContent=chosen.title;$('#missionDesc').textContent=chosen.description;
  $('#missionProgress').style.width=percent(stage)+'%';$('#missionPct').textContent=percent(stage)+'% checkpoints finished';
  $('#missionSteps').innerHTML=steps.map((s,i)=>`<span class="v13-step ${i<stage.step?'complete':i===stage.step?'current':''}" aria-current="${i===Math.min(stage.step,4)?'step':'false'}"><b>${i<stage.step?'✓':String(i+1).padStart(2,'0')}</b>${s}</span>`).join('');
 }
 function heading(number,eyebrow,title,text){return `<div class="v13-mission-head"><span class="v13-overline">CHECKPOINT ${String(number).padStart(2,'0')} / 05 · ${eyebrow}</span><h2>${title}</h2><p>${text}</p></div>`}
 function draw(){update();const i=stage.step;
  if(i===5){body.innerHTML=heading(5,'COMPLETE','Mission accomplished','All five checkpoints have been practised on this device.')+
   `<div class="v13-complete"><div class="v13-complete-mark">✦</div><h3>Keep the momentum.</h3><p>Your session is recorded for today. Visit the Progress Observatory to see your completed missions alongside lesson and review activity.</p><p class="fine">Dictation and recall were checked against model text. Writing and speaking were self-reviewed.</p><div class="actions"><button class="primary" id="missionRestart">Start a new session</button><a class="button" href="/German-Pocket-Teacher/review/?level=${chosen.level}">Review this level</a></div></div>`;
   $('#missionRestart').onclick=()=>{stage=emptyState();save()&&draw()};return;
  }
  if(i===0){const s=sentence(0);body.innerHTML=heading(1,'COMPREHENSION','Decode a real sentence','Read the German sentence, reveal its meaning, and listen to its pronunciation.')+
   `<article class="v13-prompt"><span class="v13-overline">GERMAN · ${chosen.level}</span><div class="v13-big-de" lang="de">${linkGermanWords(s.de)}</div><div class="v13-task-tools">${listen(s.de,'Hear the sentence')}<button id="missionReveal" type="button">Reveal English</button></div><div class="v13-model" id="missionModel" hidden>${escape(s.en)}</div></article><div class="actions"><button class="primary" id="missionContinue" disabled>Complete checkpoint →</button></div>`;
   $('#missionReveal').onclick=()=>{$('#missionModel').hidden=false;$('#missionContinue').disabled=false};
   $('#missionContinue').onclick=()=>{stage.results.decode=true;next(stage,1);save()&&draw()};return;
  }
  if(i===1){const s=sentence(12);body.innerHTML=heading(2,'ACTIVE RECALL','Rebuild the German sentence','Translate the complete English sentence into German. Exact-model comparison is shown, but alternative correct phrasings may exist.')+
   `<article class="v13-prompt"><span class="v13-overline">TRANSLATE INTO GERMAN</span><div class="v13-big-de">${escape(s.en)}</div><label class="field">Your German sentence<textarea id="missionRecallInput" lang="de" spellcheck="false" rows="3" maxlength="500" placeholder="Schreibe hier auf Deutsch…"></textarea></label><button type="button" class="primary" id="missionRecallCheck">Check answer</button><div id="missionRecallFeedback" role="status" aria-live="polite"></div></article><button class="primary" id="missionContinue" disabled>Continue to listening →</button>`;
   $('#missionRecallCheck').onclick=()=>{const draft=$('#missionRecallInput').value.trim();if(!draft){$('#missionRecallFeedback').textContent='Type a German answer before checking.';return}
    const exact=norm(draft)===norm(s.de);stage.results.recall={draft,exact,model:s.de,time:Date.now()};if(!save())return;
    $('#missionRecallFeedback').innerHTML=renderResult(exact?'Exact model match':'Answer recorded; compare with model','Model: '+s.de+' — '+s.en);$('#missionContinue').disabled=false};
   $('#missionContinue').onclick=()=>{next(stage,2);save()&&draw()};return;
  }
  if(i===2){const c=clip();body.innerHTML=heading(3,'OFFLINE AUDIO','Listen and transcribe','Use the packaged German recording. Write what you hear, then check against the model transcription.')+
    (c?`<div class="v13-audio"><span class="v13-overline">GERMAN DEVICE VOICE</span><button type="button" class="listen" data-say="${escape(c.de)}">▶ Play German voice</button></div><label class="field">Type the German audio transcript<textarea lang="de" id="missionListenInput" spellcheck="false" rows="3" maxlength="500" placeholder="Was hast du gehört?"></textarea></label><button class="primary" type="button" id="missionListenCheck">Check transcription</button><div id="missionListenFeedback" role="status" aria-live="polite"></div><button class="primary" id="missionContinue" disabled>Continue to reading →</button>`:'<p>The recording could not be found for this domain. Choose another domain.</p>');
    if(!c)return;
    $('#missionListenCheck').onclick=()=>{const draft=$('#missionListenInput').value.trim();if(!draft){$('#missionListenFeedback').textContent='Type what you heard first.';return}
     const exact=norm(draft)===norm(c.de);stage.results.dictation={draft,exact,model:c.de,time:Date.now()};if(!save())return;
     $('#missionListenFeedback').innerHTML=renderResult(exact?'Exact model match':'Transcript checked; review the differences','Model: '+c.de+' — '+c.en);$('#missionContinue').disabled=false};
    $('#missionContinue').onclick=()=>{next(stage,3);save()&&draw()};return;
  }
  if(i===3){const q=chosen.reading.questions[0];body.innerHTML=heading(4,'READING & MEANING','Read for meaning','Read the short scene and answer a question. Press Check answer to submit your selection.')+
   `<article class="v13-reading" lang="de">${linkGermanWords(chosen.reading.de)}</article><fieldset class="v13-question"><legend>${escape(q.q)}</legend><p lang="de">${escape(q.de||'')}</p>${q.options.map((opt,j)=>`<button type="button" data-mission-option="${j}" aria-pressed="false">${escape(opt)}</button>`).join('')}</fieldset><button type="button" id="missionReadingCheck" class="primary" disabled>Check answer</button><div id="missionReadFeedback" role="status" aria-live="polite"></div><button class="primary" id="missionContinue" disabled>Continue to production →</button>`;
   let selected=-1;body.querySelectorAll('[data-mission-option]').forEach(btn=>btn.onclick=()=>{selected=Number(btn.dataset.missionOption);body.querySelectorAll('[data-mission-option]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));$('#missionReadingCheck').disabled=false});
   $('#missionReadingCheck').onclick=()=>{if(selected<0)return;const answer=q.options[selected],correct=answer===q.answer;stage.results.reading={selected,correct,time:Date.now()};if(!save())return;
    $('#missionReadFeedback').innerHTML=renderResult(correct?'Correct answer':'Answer checked','Model answer: '+q.answer+' '+(q.explanation||''));
    body.querySelectorAll('[data-mission-option]').forEach(b=>b.disabled=true);$('#missionReadingCheck').disabled=true;$('#missionContinue').disabled=false};
   $('#missionContinue').onclick=()=>{next(stage,4);save()&&draw()};return;
  }
  if(i===4){body.innerHTML=heading(5,'WRITING + SPEAKING','Produce your own German','Write a short response, then practise the speaking prompt aloud and confirm your own review. No automatic grammar or pronunciation grade is claimed.')+
   `<div class="v13-produce"><div><span class="v13-overline">WRITING PROMPT</span><p>${escape(chosen.writing.prompt)}</p><label class="field">Your answer<textarea id="missionDraft" lang="de" spellcheck="true" rows="6" maxlength="9000" placeholder="Schreibe einen kurzen Text auf Deutsch…">${escape(stage.draft||'')}</textarea></label><p id="missionDraftWords" class="fine"></p><button class="primary" type="button" id="missionSaveDraft">Save writing draft</button><p id="missionDraftStatus" role="status" aria-live="polite"></p></div><div><span class="v13-overline">SPEAKING PROMPT</span><p>${escape(chosen.speaking.prompt)}</p><p class="fine">Speak aloud or open the domain's optional recording tool. Microphone recording is not required for session completion.</p><a class="button" href="/German-Pocket-Teacher/domains/?level=${chosen.level}&domain=${encodeURIComponent(chosen.id)}#domainSpeaking">Open speaking practice</a><label class="v13-confirm"><input id="missionSpoken" type="checkbox" ${stage.spoken?'checked':''}> I practised speaking aloud and reviewed my own response.</label></div></div><button type="button" class="primary" id="missionFinish">Complete and save mission</button><div id="missionFinishStatus" role="status" aria-live="polite"></div>`;
   const draft=$('#missionDraft');function wordCount(){const n=draft.value.trim().split(/\s+/).filter(Boolean).length;$('#missionDraftWords').textContent=n+' words · suggested '+chosen.writing.goal;return n}draft.oninput=wordCount;wordCount();
   $('#missionSaveDraft').onclick=()=>{stage.draft=draft.value;$('#missionDraftStatus').textContent=save()?'Writing saved on this device.':'Unable to save.'};
   $('#missionSpoken').onchange=e=>{stage.spoken=e.target.checked;save()};
   $('#missionFinish').onclick=()=>{if(wordCount()<12){$('#missionFinishStatus').textContent='Write at least 12 words before completing the writing checkpoint.';draft.focus();return}if(!$('#missionSpoken').checked){$('#missionFinishStatus').textContent='Confirm that you practised speaking before completing the session.';return}
     stage.draft=draft.value;stage.spoken=true;stage.results.production={wordCount:wordCount(),selfReviewedSpeaking:true,time:Date.now()};next(stage,5);stage.complete=true;stage.finishedAt=Date.now();if(!save())return;
     const list=get('mission:daily:'+localDay(),[]);if(Array.isArray(list)&&!list.includes(chosen.id))set('mission:daily:'+localDay(),[...list,chosen.id]);draw()};
  }
 }
 $('#missionLevel').onchange=e=>{const l=level(e.target.value);chosen=all.find(d=>d.level===l);pick()};domainSelect.onchange=e=>{chosen=all.find(d=>d.id===e.target.value)||chosen;stage=read();draw()};pick();
}
