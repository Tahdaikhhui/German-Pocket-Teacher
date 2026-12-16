import {clues} from './listening-clues.js';
import {reviewPlayer} from '../listening-review.js';
import {attemptStore} from '../attempt-store.js';
import {audioReady,outputReady,prepareStudyClips,playStudyClip} from '/German-Pocket-Teacher/js/study-audio.js';
import {pagesFetch} from '../../js/pages-data.js';
import {speakGerman,stopGerman,voicePanelHTML,mountVoiceChoice} from '/German-Pocket-Teacher/js/voice-v182.js';
const app=document.querySelector('#advancedApp');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const query=new URLSearchParams(location.search);const level=['B1','B2'].includes(query.get('level'))?query.get('level'):'B1';const setNo=Number(query.get('set'));const mod=['reading','listening','writing','speaking'].includes(query.get('module'))?query.get('module'):'reading';const labels={reading:'Lesen · Reading',listening:'Hören · Listening',writing:'Schreiben · Writing',speaking:'Sprechen · Speaking'};
const slug=()=>`pocket2:certification:advanced:${level}:${setNo}:${mod}`;
let preparedAudio=null, preparedSlow=null;
let data=null,set=null,state=null,tick=null,recorder=null,stream=null,recordedURL=null,recordedParts=[],disposeVoice=()=>{};
const href=(item,module)=>`/German-Pocket-Teacher/certification/advanced/session/?level=${item.level}&set=${item.number}&module=${module}`;
let micEpoch=0;
function stopAttempt(keepAudio=false){
 micEpoch++;
 clearInterval(tick);stopGerman();if(!keepAudio)preparedAudio=preparedSlow=null;
 if(recorder?.state==='recording')recorder.stop();
 stream?.getTracks().forEach(t=>t.stop());
 if(recordedURL){URL.revokeObjectURL(recordedURL);recordedURL=null}
}
const store=attemptStore(app,slug(),stopAttempt);
function load(){
 return store.load(o=>o?.version===1 && ['running','expired','submitted'].includes(o.status) &&
  Number.isFinite(o.startedAt) && Number.isFinite(o.deadline) && o.deadline>o.startedAt &&
  o.answers && typeof o.answers==='object' && !Array.isArray(o.answers) ? o : null);
}
function save(first=false){
 const ok=store.save(state,first?null:()=>save());
 if(store.blocked)return false;
 const note=document.querySelector('#advNote'),badge=document.querySelector('#advSaved');
 if(note)note.textContent=ok?'':'Not saved. Check storage and retry before leaving.';
 if(badge)badge.textContent=ok?'Saved locally':'Not saved';
 const count=document.querySelector('#advWordCount');
 if(count)count.textContent=wordCount(state.draft,ok);
 const title=document.querySelector('#advancedApp .adv-hero h1');
 if(title&&state.status!=='running')title.textContent=ok?(state.status==='expired'?'Time expired — practice ended':'Module practice saved'):'Practice ended · result not saved';
 return ok;
}
const wordCount=(text,ok)=>((text||'').trim().match(/\S+/g)||[]).length+' words · '+(ok?'autosaved':'not saved');
const minutes=m=>set.practiceDurations[m];const fullMinutes=m=>set.moduleDurations[m];const left=()=>Math.max(0,Math.ceil((state.deadline-Date.now())/1000));const time=s=>`${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s%3600/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function progress(item,module){try{const v=JSON.parse(localStorage.getItem(`pocket2:certification:advanced:${item.level}:${item.number}:${module}`)||'null');return ['submitted','expired'].includes(v?.status)?'Completed':v?.status==='running'?'Continue':'Start'}catch{return 'Start'}}
function catalog(){const list=data.sets.filter(x=>x.level===level);app.innerHTML=`<section class="adv-hero"><span class="cp-pill">FREE · PILOT MODULE TRAINING</span><h1>B1 & B2 Certificate Preparation</h1><p>Original short-form German reading, listening, writing and speaking tasks. Each module has its own practice timer and saved progress. These are <b>not</b> full-length model examinations and have not been independently teacher-validated.</p></section><div class="cp-panel"><h2>Choose your level</h2><div class="adv-actions"><a class="cp-button ${level==='B1'?'':'secondary'}" href="?level=B1">B1 · intermediate</a><a class="cp-button ${level==='B2'?'':'secondary'}" href="?level=B2">B2 · upper intermediate</a><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/">A1 & A2 mock papers</a></div><p class="cp-muted">Official adult module times: B1 Reading 65, Listening 40, Writing 60, Speaking 15 min; B2 Reading 65, Listening 40, Writing 75, Speaking 15 min. The shorter timers here match the <em>short drills</em>, not the official full exams.</p></div><div class="cp-callout cp-alert" style="margin:1rem 0"><strong>Editorial status:</strong> Independent original practice drafts. Reading and listening questions are auto-checked; written and spoken responses are for self-/teacher review, never automatically certified. Listening uses the academy’s generated study audio. Transcript study is available without audio.</div><div class="cp-grid" style="margin-top:1rem">${list.map(x=>`<article class="cp-panel adv-module-card"><div class="cp-row"><span class="cp-pill">${x.level} · Set ${x.number}</span><span class="cp-muted">${esc(x.focus)}</span></div><h2>${esc(x.title)}</h2><p>Choose a skill to practise independently.</p><div class="adv-module-grid">${Object.keys(labels).map(m=>`<a class="adv-module-link" href="${href(x,m)}"><strong>${esc(labels[m])}</strong><small>${x.practiceDurations[m]} min drill · ${progress(x,m)}</small></a>`).join('')}</div></article>`).join('')}</div><section class="cp-panel" style="margin-top:1rem"><h2>Official preparation resources</h2><p><a href="${data.officialSources[level]}" target="_blank" rel="noopener noreferrer">Goethe-Institut: ${level} examination information</a></p><p><a href="https://www.goethe.de/en/spr/prf/ueb/pb${level==='B1'?'1':'2'}.html" target="_blank" rel="noopener noreferrer">Goethe-Institut: authentic ${level} practice material and audio</a></p><p>These links lead to Goethe's own material; no copyrighted Goethe model examination is included in this ZIP.</p></section>`}
function nav(){return `<p class="cp-crumb"><a href="/German-Pocket-Teacher/certification/advanced/?level=${level}">← ${level} module sets</a></p><div class="adv-path">${Object.keys(labels).map(m=>`<a href="${href(set,m)}" ${m===mod?'aria-current="page"':''}>${esc(labels[m])}</a>`).join('')}</div>`}
function start(){disposeVoice();app.innerHTML=`${nav()}<section class="adv-hero"><span class="cp-pill">${level} · SET ${set.number} · ${esc(labels[mod])}</span><h1>${esc(set.title)}</h1><p>${minutes(mod)}-minute focused practice drill. The official Goethe adult ${level} ${mod} module is ${fullMinutes(mod)} minutes. This exercise covers only part of the exam.</p></section><section class="cp-panel"><h2>Ready to start?</h2><p>This practice timer starts only after you press Begin. It does not pause when you switch tabs or refresh. Answers and drafts are stored in this browser and included in the site's progress backup. Listening drills check that the recording loads and your browser can play audio before starting the timer.</p><div class="adv-actions"><button class="cp-button" id="advStart">Begin ${esc(labels[mod])} · ${minutes(mod)} min</button><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/advanced/?level=${level}">Choose another set</a></div>${mod==='listening'?`<p id="advPreflight" role="status"></p><details><summary>Study the transcript without a timer</summary><p>This does not start or record an exam attempt.</p><p lang="de" class="adv-transcript">${esc(set.listening)}</p></details>`:''}</section>${mod==='listening'?voicePanelHTML():''}`;
 if(mod==='listening')disposeVoice=mountVoiceChoice(app.querySelector('.voice-v191-panel'));
 const begin=document.querySelector('#advStart');
 begin.onclick=async()=>{
 if(mod==='listening'){
  const note=document.querySelector('#advPreflight');begin.disabled=true;
  note.textContent='Checking listening audio…';
  stopGerman();
  const output=outputReady();
  preparedAudio=await prepareStudyClips([set.listeningAudio],'de');
  if(!preparedAudio||!(await output)){
   preparedAudio=preparedSlow=null;
   note.textContent='Listening audio or playback could not start. The timer has not started. Check your speakers and connection, then retry or use the transcript below.';begin.disabled=false;return
  }
  preparedSlow=await prepareStudyClips([set.listeningAudio],'de',{slow:true,prepared:preparedAudio})||null;
 }
 const t=Date.now();state={version:1,status:'running',startedAt:t,deadline:t+minutes(mod)*60000,submittedAt:null,answers:{},draft:'',checked:false,transcriptOpened:false};
 if(store.blocked||!begin.isConnected)return;
 if(!save(true)){
  if(store.blocked)return;
  state=null;begin.disabled=false;
  const note=document.querySelector('#advPreflight')||document.createElement('p');
  if(!note.isConnected)begin.after(note);
  note.setAttribute('role','alert');
  note.textContent='Your browser could not save the attempt. Enable local storage and retry. The timer has not started.';
  return
 }
 exam()}}
function restoreListeningAudio(){
 if(mod!=='listening'||preparedAudio||state?.status!=='running'||left()===0)return;
 const attempt=state,status=app.querySelector('#advVoiceStatus');
 if(!status)return;
 const voice=app.querySelector('#advTTS'),slow=app.querySelector('#advSlow');
 const retry=document.createElement('button');retry.type='button';retry.className='cp-button secondary';retry.textContent='Retry listening audio';
 retry.dataset.audioRetry='';status.after(retry);
 async function load(){
  retry.hidden=true;voice.disabled=slow.disabled=true;
  status.textContent='Restoring listening audio. Your original countdown is still running.';
  const clips=await prepareStudyClips([set.listeningAudio],'de');
  const slowed=clips&&(await prepareStudyClips([set.listeningAudio],'de',{slow:true,prepared:clips}));
  if(state!==attempt||store.blocked||state.status!=='running'||!retry.isConnected)return;
  if(left()===0){submit(true);return}
  preparedAudio=clips||null;preparedSlow=slowed||null;
  voice.disabled=slow.disabled=!preparedAudio;
  status.textContent=preparedAudio?'Listening audio is ready.':'Listening audio could not load. Reconnect and retry. Your original countdown is still running.';
  retry.hidden=Boolean(preparedAudio);
 }
 retry.onclick=load;
 void load();
}
function questions(items){return items.map((q,i)=>`<fieldset class="adv-question"><legend>${i+1}. ${esc(q.prompt)}</legend>${q.options.map((opt,j)=>`<label class="adv-option"><input type="radio" name="q${i}" data-q="${i}" value="${j}" ${state.answers[i]===j?'checked':''}><span>${esc(opt)}</span></label>`).join('')}</fieldset>`).join('')}
function listenBody(){return voicePanelHTML()+`<p>Listen to the German dialogue, then answer the questions. The generated study clip uses one voice; the transcript labels each speaker. The transcript and answers appear after submission. For untimed transcript study, use the study option before starting a drill.</p><div class="cp-panel adv-voice"><div class="adv-actions"><button class="cp-button secondary" id="advTTS">Play German dialogue</button><button type="button" id="advSlow" class="cp-button secondary">Play slowly</button><button type="button" id="advAudioStop" class="cp-button secondary">Stop audio</button></div><p id="advVoiceStatus" class="cp-muted" role="status">Use Play to hear the built-in clip.</p></div>${questions(set.listeningQuestions)}`}
function writingBody(){return `<p lang="de" class="adv-sheet">${esc(set.writing)}</p><label class="cp-field" for="advDraft">Write your German response</label><textarea id="advDraft" class="adv-area" maxlength="12000" spellcheck="true" lang="de" placeholder="Schreiben Sie Ihren Text hier …">${esc(state.draft||'')}</textarea><p id="advWordCount" class="cp-muted"></p><p class="adv-note">Writing is saved automatically. It is not marked automatically: a teacher or partner should review communicative purpose, structure, grammar and vocabulary.</p>`}
function speakingBody(){return `<p lang="de" class="adv-sheet">${esc(set.speaking)}</p><div class="cp-panel"><h3>Optional microphone recording</h3><div class="adv-inline-controls"><button class="cp-button secondary" id="advRecord">Start recording</button><button class="cp-button secondary" id="advStop" disabled>Stop</button><a id="advDownload" class="cp-button secondary cp-hide" download="german-speaking-practice.webm">Download recording</a></div><audio controls id="advPlayback" class="cp-hide"></audio><p class="cp-muted" id="advMicStatus" role="status">Recording needs permission. It stays on this device, is not uploaded, and cannot be restored from progress backup.</p></div><div class="cp-panel"><h3>Self-review checklist</h3><p>After speaking, check whether you presented a clear structure, gave reasons and examples, responded to possible objections and used appropriate vocabulary. A conversation partner is recommended for realistic speaking practice.</p></div>`}
function exam(){disposeVoice();if(state.status!=='running')return results();if(left()===0)return submit(true);app.innerHTML=`${nav()}<section class="adv-hero"><span class="cp-pill">${level} · SET ${set.number} · ${esc(labels[mod])}</span><h1>${esc(set.title)}</h1><p>Short-format module training · official duration ${fullMinutes(mod)} min · practice clock ${minutes(mod)} min</p></section><div class="cp-toolbar"><div><small class="cp-muted">Practice time remaining</small><div id="advClock" class="adv-clock" role="timer">${time(left())}</div></div><span id="advSaved" role="status">Saved locally</span><a href="#advFinish" class="cp-button secondary">Go to finish</a></div><section class="cp-panel" style="margin-top:1rem"><h2>${esc(labels[mod])}</h2>${mod==='reading'?`<p class="adv-sheet" lang="de">${esc(set.reading)}</p>${questions(set.readingQuestions)}`:mod==='listening'?listenBody():mod==='writing'?writingBody():speakingBody()}<p id="advNote" role="status"></p><div class="adv-actions" id="advFinish"><button class="cp-button" id="advSubmit">${['reading','listening'].includes(mod)?'Submit and check answers':'Finish and save practice'}</button><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/advanced/?level=${level}">Back to module list</a></div></section>`;
 function editable(){
  if(store.blocked||state?.status!=='running')return false;
  if(left()===0){submit(true);return false}
  return true;
 }
 document.querySelectorAll('[data-q]').forEach(el=>el.addEventListener('change',()=>{
  if(!editable())return;
  state.answers[el.dataset.q]=Number(el.value);
  if(save())document.querySelector('#advSaved').textContent='Answer saved';
 }));
 const draft=document.querySelector('#advDraft');
 if(draft){
  document.querySelector('#advWordCount').textContent=wordCount(draft.value,true);
  draft.addEventListener('input',()=>{if(editable()){state.draft=draft.value;save()}});
 }
 if(document.querySelector('.voice-v191-panel'))disposeVoice=mountVoiceChoice(document.querySelector('.voice-v191-panel'));
 const voice=document.querySelector('#advTTS');if(voice){const out=document.querySelector('#advVoiceStatus');
 const play=slow=>{
  if(left()===0){submit(true);return}
  stopGerman();
  const normalOnly=slow&&preparedAudio&&!preparedSlow;
  const started=playStudyClip(set.listeningAudio,'de',{slow,prepared:slow?preparedSlow||preparedAudio:preparedAudio,onStatus:msg=>{
   out.textContent=(normalOnly?'Using a slowed version of the loaded recording. ':'')+msg
  }});
  if(!started)out.textContent='This audio could not start. Retry playback or finish for the transcript.';
 };
 voice.onclick=()=>play(false);document.querySelector('#advSlow').onclick=()=>play(true);document.querySelector('#advAudioStop').onclick=()=>{stopGerman();out.textContent='Playback stopped.'};}

 document.querySelector('#advSubmit').onclick=()=>{if(!window.confirm('Finish this practice module and reveal review information?'))return;submit(false)};
 const recordBtn=document.querySelector('#advRecord');if(recordBtn)recordBtn.onclick=async()=>{let status=document.querySelector('#advMicStatus');if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='Recording is not supported by this browser. Practise with a partner.';return}recordBtn.disabled=true;
 const epoch=++micEpoch;
 try{
 const input=await navigator.mediaDevices.getUserMedia({audio:true});
 if(epoch!==micEpoch||!recordBtn.isConnected||!editable()){input.getTracks().forEach(t=>t.stop());return}
 stream=input;
 let opts=MediaRecorder.isTypeSupported?.('audio/webm')?{mimeType:'audio/webm'}:{};recorder=new MediaRecorder(stream,opts);recordedParts=[];recorder.ondataavailable=e=>{if(e.data.size)recordedParts.push(e.data)};recorder.onstop=()=>{
 input.getTracks().forEach(t=>t.stop());
 if(epoch!==micEpoch||!recordBtn.isConnected)return;
 recordBtn.disabled=false;
 let blob=new Blob(recordedParts,{type:recorder.mimeType||'audio/webm'});if(recordedURL)URL.revokeObjectURL(recordedURL);recordedURL=URL.createObjectURL(blob);const p=document.querySelector('#advPlayback');const d=document.querySelector('#advDownload');if(p){p.src=recordedURL;p.classList.remove('cp-hide')}if(d){d.download='german-speaking-practice.'+(blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm');d.href=recordedURL;d.classList.remove('cp-hide')}stream?.getTracks().forEach(t=>t.stop());status.textContent='Recording saved temporarily in this page. Download it before leaving.'};recorder.start();recordBtn.disabled=true;document.querySelector('#advStop').disabled=false;status.textContent='Recording…'}catch(e){if(epoch!==micEpoch)return;stream?.getTracks().forEach(t=>t.stop());recordBtn.disabled=false;status.textContent='Microphone permission denied or unavailable. Continue speaking practice without recording.'}};
 const stopBtn=document.querySelector('#advStop');if(stopBtn)stopBtn.onclick=()=>{if(recorder?.state==='recording')recorder.stop();stopBtn.disabled=true};
 clearInterval(tick);tick=setInterval(refreshClock,500);
}
function refreshClock(){
 if(store.blocked||state?.status!=='running')return;
 const clock=document.querySelector('#advClock');
 if(!clock)return;
 const t=left();clock.textContent=time(t);clock.classList.toggle('urgent',t<=120);
 if(t===0)submit(true);
}
document.addEventListener('visibilitychange',refreshClock);
window.addEventListener('pageshow',e=>{
 refreshClock();
 if(e.persisted&&!store.blocked&&state?.status==='running'){
  clearInterval(tick);
  tick=setInterval(refreshClock,500);
  const record=app.querySelector('#advRecord');
  if(record){record.disabled=false;app.querySelector('#advStop').disabled=true;app.querySelector('#advMicStatus').textContent='Ready to record again.'}
  app.querySelector('[data-audio-retry]')?.remove();
  restoreListeningAudio();
 }
});
function submit(expired){
 if(store.blocked||state?.status!=='running')return;
 state.status=expired||left()===0?'expired':'submitted';
 state.submittedAt=Date.now();stopAttempt(true);results();save();
}
function listeningHint(i){
 if(mod!=='listening')return '';
 const hint=clues[set.id]?.[i];
 if(!hint||!set.listeningAudio.includes(hint[0]))return '';
 return `<p><strong>Listen for</strong> <q lang="de">${esc(hint[0])}</q></p><p>${esc(hint[1])}</p>`;
}
function results(){disposeVoice();const qs=mod==='reading'?set.readingQuestions:set.listeningQuestions;const scored=mod==='reading'||mod==='listening';let correct=0;if(scored)for(let i=0;i<qs.length;i++)if(state.answers[i]===qs[i].answer)correct++;const next={reading:'listening',listening:'writing',writing:'speaking',speaking:null}[mod];app.innerHTML=`${nav()}<section class="adv-hero"><span class="cp-pill">${level} · SET ${set.number} · ${esc(labels[mod])}</span><h1>${state.status==='expired'?'Time expired — practice ended':'Module practice saved'}</h1><p>${esc(set.title)} · Short-form skill practice, not a Goethe certificate result.</p></section><section class="cp-panel"><h2>Review</h2>${scored?`<p class="cp-result">${correct} / ${qs.length} answers matched the practice key.</p><p class="adv-warn">Provisional practice feedback only. This short drill is not a full ${level} module or an official score.</p>${qs.map((q,i)=>`<div class="cp-panel" style="margin:.75rem 0"><strong>${i+1}. ${esc(q.prompt)}</strong><p>Your answer: ${Number.isInteger(state.answers[i])?esc(q.options[state.answers[i]]):'Not answered'}</p><p class="cp-key">Model answer: ${esc(q.options[q.answer])}</p>${listeningHint(i)}</div>`).join('')}`:`<p class="adv-feedback">Your ${mod==='writing'?'writing draft':'speaking practice'} is marked as attempted. It has not been scored automatically.</p>${mod==='writing'?`<h3>Your draft</h3><p class="adv-transcript" lang="de">${esc(state.draft||'No draft saved.')}</p>`:`<p>Review your spoken response using the checklist and, if possible, get feedback from a partner or teacher.</p>`}<ul class="adv-criteria"><li>Communicative goal and relevance</li><li>Coherent structure and clear progression</li><li>Appropriate vocabulary and grammar</li><li>${mod==='speaking'?'Pronunciation, interaction and response to questions':'Appropriate register and spelling'}</li></ul>`}${mod==='listening'?`<div id="reviewAudio"></div><details open><summary>Listening transcript</summary><p class="adv-transcript" lang="de">${esc(set.listening)}</p></details>`:''}<div class="adv-actions">${next?`<a class="cp-button" href="${href(set,next)}">Continue to ${esc(labels[next])} →</a>`:set.number<(data.sets.filter(x=>x.level===level).length)?`<a class="cp-button" href="${href(data.sets.find(x=>x.level===level&&x.number===set.number+1),'reading')}">Next training set →</a>`:`<a class="cp-button" href="/German-Pocket-Teacher/certification/advanced/?level=${level}">Return to level catalogue</a>`}<a class="cp-button secondary" href="/German-Pocket-Teacher/certification/advanced/?level=${level}">All modules</a><button class="cp-button secondary" id="advRestart">Retry this drill</button></div></section>`;if(mod==='listening')reviewPlayer(app.querySelector('#reviewAudio'),set.listeningAudio,preparedAudio,preparedSlow);
 document.querySelector('#advRestart').onclick=()=>{if(confirm('Erase this module attempt, including answers, drafts and timer?')){try{if(!store.remove())return;stopAttempt();state=null;start()}catch{alert('Storage unavailable. Your attempt has been kept.')}}}}
Promise.all([audioReady,pagesFetch('/German-Pocket-Teacher/data/advanced-certification-v16_4.json')]).then(([,response])=>response).then(r=>{if(!r.ok)throw Error('Missing B1/B2 training data');return r.json()}).then(d=>{data=d;if(location.pathname.includes('/session/')){set=data.sets.find(x=>x.level===level&&x.number===setNo);if(!set){app.innerHTML='<div class="cp-panel">Training set not found. <a href="/German-Pocket-Teacher/certification/advanced/">Browse available modules</a>.</div>';return}state=load();if(store.blocked)return;if(state){if(state.status==='running'){exam();restoreListeningAudio()}else results()}else start()}else catalog()}).catch(e=>{app.innerHTML='<section class="cp-panel"><h1>Practice could not load</h1><p role="alert">Reconnect and try again. A running attempt keeps its original deadline.</p><button type="button" class="cp-button">Try again</button></section>';app.querySelector('button').onclick=()=>location.reload()});

window.addEventListener('pagehide',()=>{stopAttempt();disposeVoice()});
