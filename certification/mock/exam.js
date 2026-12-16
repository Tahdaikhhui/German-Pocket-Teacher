import {listeningFeedback} from './listening-feedback.js';
import {reviewPlayer} from '../listening-review.js';
import {attemptStore} from '../attempt-store.js';
import {audioReady} from '/German-Pocket-Teacher/js/study-audio.js';
import {hasStudyClip,outputReady,prepareStudyClips,playStudyClip,stopStudyAudio} from '/German-Pocket-Teacher/js/study-audio.js';
import {pagesFetch} from '../../js/pages-data.js';
import {voicePanelHTML,mountVoiceChoice,bindVoicePlayers,stopGerman} from '/German-Pocket-Teacher/js/voice-v182.js';
import {attemptKey} from './revision.js';
import {setupQuestionNavigator} from './question-navigator.js';
import {durationMinutes,readingParts,listeningParts,answerKey,grade,countAnswers,secondsRemaining,validateAttempt} from './exam-model.js?v=transcript-clock';
const app=document.querySelector('#cpApp');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const params=new URLSearchParams(location.search);
const level=params.get('level');const test=Number(params.get('test'));
const valid=(level==='A1'||level==='A2')&&Number.isInteger(test)&&test>=1&&test<=50;
const id=String(level).toLowerCase()+'-'+test;
const practice=params.get('mode')==='practice';
const legacyKey='pocket2:certification:'+id+(practice?':practice':'');
const key=attemptKey(id,practice);
const historyKey=key+':history';
let disposeVoiceChoice=()=>{},mock=null,state=null,timerId=null,recording=null,micStream=null,micUrl=null,micChunks=[];
let preparedAudio=null;
const now=()=>Date.now();
const clockOn=()=>Number.isFinite(state?.deadline);
const siteTracksOnly=()=>!practice&&state?.audioMode==='bundled';
function stopListening(){stopStudyAudio();stopGerman()}
const store=attemptStore(app,key,()=>{
 clearInterval(timerId);stopListening();preparedAudio=null;cleanRecord();
});
function loadState(){
 return store.load(raw=>validateAttempt(raw,mock,id,practice));
}
function save(first=false){
 const ok=store.save(state,first?null:()=>save());
 if(store.blocked)return false;
 const scoreNotice=app.querySelector('#cpScoreNotice');
 if(ok&&scoreNotice?.textContent.includes('not saved'))scoreNotice.textContent='Self-assessment saved in this browser.';
 setNote(ok?'':'Not saved. Check storage and retry before leaving.');
 for(const el of app.querySelectorAll('textarea[data-writing]')){
  const info=document.querySelector('#wordcount-'+el.dataset.writing);
  if(info)info.textContent=el.value.trim().split(/\s+/).filter(Boolean).length+
   (ok?' words · Autosaved in this browser':' words · Not saved');
 }
 const title=app.querySelector('.cp-hero h1');
 if(title&&state.status!=='running'){
  title.dataset.original??=title.textContent;
  title.textContent=ok?title.dataset.original:'Practice ended · result not saved';
 }
 return ok;
}
function setNote(t){const n=document.querySelector('#cpNotice');if(n)n.textContent=t}
const timeText=seconds=>`${String(Math.floor(seconds/3600)).padStart(2,'0')}:${String(Math.floor(seconds%3600/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
let micEpoch=0;
function cleanRecord(){micEpoch++;try{if(recording&&recording.state!=='inactive')recording.stop()}catch{}try{micStream?.getTracks().forEach(t=>t.stop())}catch{}recording=null;micStream=null}
function nav(){return `<p class="cp-crumb"><a href="/German-Pocket-Teacher/certification/academy/?level=${level}#online-mocks">← ${level} package / all 50 online mocks</a></p>`}
const budgets=()=>level==='A1'?[25,20,20,15]:[30,30,30,15];
function pacing(link=false){const names=['Reading','Listening','Writing','Speaking'];return `<div class="v17-pacing" aria-label="Recommended section time budgets">${names.map((n,i)=>link?`<a href="#cp${n}">${n} · ${budgets()[i]} min</a>`:`<span>${n} · ${budgets()[i]} min</span>`).join('')}</div>`}
function startScreen(){disposeVoiceChoice();stopListening();let minutes=durationMinutes(level);app.innerHTML=`${nav()}<section class="cp-hero"><span class="cp-pill">FREE · UNOFFICIAL PRACTICE</span><p class="cp-eyebrow">${level} · Mock ${String(test).padStart(2,'0')}</p><h1>${esc(mock.theme)}</h1><p>Settle in before starting. The clock starts only when you press <strong>Begin timed test</strong>. The timer does not pause when switching tabs or refreshing.</p><div class="cp-stats"><span>${minutes} minutes</span><span>${level==='A1'?'30':'40'} marked questions</span><span>${mock.hoer_tracks.length} listening passages</span><span>Writing + speaking</span></div></section><section class="cp-panel"><h2>Before you begin</h2>${pacing()}<p>These are section time budgets within one continuous timer; they are not separate enforced deadlines. <a href="/German-Pocket-Teacher/certification/guidelines/">Read the detailed exam guide</a> before you start.</p><p>All answer selections and written drafts are saved in this browser. On expiry, the test submits automatically. Use headphones. A new timed mock starts only when every built-in listening clip loads and decodes. If this paper has no complete set of clips, use untimed study with transcripts. Practice replay rules are not official exam administration. Writing and speaking cannot be automatically assessed reliably.</p><p class="cp-callout"><strong>Content source:</strong> ${test<=8?'Original uploaded practice paper — answer keys pending editorial review.':'New structured exam-style practice — automatically generated and not yet human proofread.'}</p><div class="cp-callout cp-alert">This is independent, unofficial Goethe-aligned practice. Mocks 01–08 are your supplied, unreviewed papers; mocks 09–50 are structured topic-based practice variants that require human linguistic and answer-key review. Scores are provisional and no certificate is issued.</div><p class="cp-row"><button class="cp-button" id="cpBegin">Begin timed test · ${minutes} min</button><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/academy/?level=${level}#online-mocks">Back to your online mock library</a><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/advanced/">B1/B2 module training</a></p></section>`;
 if(practice){app.querySelector('.cp-hero p:last-of-type').textContent='Practice with transcripts. Start a countdown to work on your pacing, or study without a time limit.';app.querySelector('#cpBegin').textContent='Begin untimed practice';app.querySelector('.cp-stats span').textContent=minutes+' min optional countdown';app.querySelector('.cp-panel').querySelectorAll('p').forEach(p=>{if(p.textContent.includes('On expiry'))p.textContent='Answers and writing are saved on this device. Submit when ready; writing and speaking require human or learner review.';if(p.textContent.includes('continuous timer'))p.textContent='Section budgets are suggestions, not separate timers.'});app.querySelector('.cp-panel').insertAdjacentHTML('afterbegin','<p class="cp-callout">Transcripts are available throughout. The countdown is for pacing practice, not a listening exam. When it runs out, your answers are submitted automatically.</p>')}
 if(practice){app.querySelector('.cp-panel').insertAdjacentHTML('beforebegin',voicePanelHTML());disposeVoiceChoice=mountVoiceChoice(app.querySelector('.voice-v191-panel'))}
 let legacyExists=false;try{legacyExists=!!(localStorage.getItem(legacyKey)||localStorage.getItem(attemptKey(id,practice,'v182')))}catch{}if(legacyExists){const n=document.createElement('p');n.className='cp-callout';n.textContent='Your earlier attempt is preserved. The reading questions and keys have been revised; start a fresh attempt. Open your exam dashboard to view archived scores against their original keys.';app.querySelector('#cpBegin').closest('p').before(n)}
 const begin=document.querySelector('#cpBegin');
 let startWithClock;
 if(practice){startWithClock=document.createElement('button');startWithClock.type='button';startWithClock.className='cp-button';startWithClock.textContent='Begin timed transcript practice · '+minutes+' min';begin.classList.add('secondary');begin.before(startWithClock);}
 const texts=mock.hoer_tracks.map(track=>track.s);
 const hasCompleteSet=texts.length>0&&texts.every(text=>hasStudyClip(text,'de'));
 let checkButton,readinessStatus;
 if(!practice){
  const controls=document.createElement('div');
  controls.className='cp-callout';
  controls.innerHTML=`<h3>Check listening before you start</h3><p>Play the sample to check your speakers. We check the audio files and browser playback before the timer starts. The sample contains no exam answers.</p><p class="cp-row"><button type="button" class="cp-button secondary" id="cpSample" data-say="Guten Morgen">Play sample greeting</button><button type="button" class="cp-button secondary" id="cpCheckAudio">Check listening audio</button><a class="cp-button secondary" href="?level=${level}&amp;test=${test}&amp;mode=practice">Open transcript practice</a></p><p id="cpAudioReadiness" role="status" aria-live="polite"></p>`;
  begin.closest('p').before(controls);
  checkButton=controls.querySelector('#cpCheckAudio');readinessStatus=controls.querySelector('#cpAudioReadiness');
  if(!hasCompleteSet){begin.remove();checkButton.remove();readinessStatus.textContent='Built-in audio is incomplete or unsupported in this browser. Use transcript practice with a countdown, or study at your own pace.';if(test!==1){const sample=document.createElement('a');sample.href='?level='+level+'&test=1';sample.textContent='Try Mock 01 with built-in listening audio';controls.append(sample)}}
 }
 const waitForAudio=async()=>{
  if(!hasCompleteSet)return false;
  readinessStatus.textContent='Checking bundled listening clips…';
  stopListening();
  const running=outputReady();
  if(!preparedAudio)preparedAudio=(await prepareStudyClips(texts))||null;
  const ready=await running;
  if(preparedAudio&&!ready){
    readinessStatus.textContent='Audio output is paused. The timer has not started. Check speaker and playback permissions, then try again or open transcript practice.';
    return false
  }
  const ok=Boolean(preparedAudio);
  readinessStatus.textContent=ok
   ?`All ${texts.length} bundled clips loaded and decoded. These clips use generated study audio, not human recordings.`
   :'Bundled audio did not load. The timer has not started. Try again or open untimed practice for transcripts.';
  return ok;
 };
 const setBusy=busy=>{begin.disabled=busy;if(checkButton)checkButton.disabled=busy;
  const sample=document.querySelector('#cpSample');if(sample)sample.disabled=busy;if(startWithClock)startWithClock.disabled=busy};
 if(checkButton)checkButton.onclick=async()=>{setBusy(true);try{await waitForAudio()}finally{setBusy(false)}};
 const beginAttempt=async(timed)=>{
  setBusy(true);
  try{
   if(!practice&&!(await waitForAudio()))return;
   stopListening();disposeVoiceChoice();const start=now();
   state={version:1,id,audioMode:practice?null:'bundled',status:'running',startedAt:start,deadline:timed?start+minutes*60000:null,practiceClockStartedAt:practice&&timed?start:null,endedAt:null,answers:{},writing:['',''],selfScores:{writing:null,speaking:null},flags:[]};
   if(store.blocked||!begin.isConnected)return;
   if(!save(true)){if(store.blocked)return;state=null;alert('Browser storage is unavailable. Enable local storage before starting.');return}
   renderExam();
  }finally{setBusy(false)}
 };
 begin.onclick=()=>beginAttempt(!practice);
 if(startWithClock)startWithClock.onclick=()=>beginAttempt(true);
}
function questionGroup(questions,prefix){return `<div class="cp-questions">${questions.map((q,i)=>{const qid=prefix+'-'+i;return `<fieldset class="cp-question" data-question="${qid}"><legend>${i+1}. ${esc(q[0])}</legend>${q[1].map((opt,j)=>`<label class="cp-option"><input type="radio" name="${qid}" value="${j}" data-answer="${qid}" ${state.answers[qid]===j?'checked':''}><span>${esc(opt)}</span></label>`).join('')}</fieldset>`}).join('')}</div>`}
function readingHTML(){
 const guidance=mock.origin==='structured_practice_variant'
  ? '<p class="cp-muted" data-independent-texts>Each reading text describes a separate situation. Use only the text above each group of questions.</p>' : '';
 return guidance+readingParts(mock).map(([title,passage,qs],i)=>`<section class="cp-panel cp-paper cp-reading-group" id="read-${i}"><h2>${esc(title)}</h2><p class="cp-source" lang="de">${esc(passage)}</p>${questionGroup(qs,'r-'+i)}</section>`).join('')}
function listeningHTML(){
 const bundled=siteTracksOnly();
 return (bundled||practice?'':voicePanelHTML())+listeningParts(mock).map(([title,f,transcript,qs],i)=>{
  const playable=!practice||hasStudyClip(transcript,'de');
  const status=bundled?'Plays the site’s generated study track, not official or human-recorded exam audio.':practice?'Built-in study audio is available for this passage.':'Tap Play to hear this passage if a clip is available.';
  const controls=playable?`<div class="cp-row"><button type="button" class="cp-button" data-device-track="${i}">▶ ${bundled?'Play listening audio':'Play audio'}</button>${practice?`<button type="button" class="cp-button secondary" data-device-track="${i}" data-speed="slow">Play slowly</button>`:''}<button type="button" class="cp-button secondary" data-stop-track>Stop</button></div><p class="cp-muted" role="status" data-track-status>${status}</p>`:'<p class="cp-muted">No recording yet. Use the study transcript to practise.</p>';
  return `<section class="cp-panel cp-paper cp-listening-group" id="listen-${i}" data-track-panel><h2>${esc(title)}</h2><p class="cp-muted">${practice?'Use the German passage below to answer the questions.':'Hear the German passage, then answer the questions. Transcript appears after submission.'}</p>${controls}${practice?`<details><summary>Study transcript</summary><p lang="de">${esc(transcript)}</p></details>`:''}${questionGroup(qs,'h-'+i)}</section>`;
 }).join('');
}
function restoreListeningAudio(){
 if(!siteTracksOnly()||preparedAudio||state.status!=='running'||secondsRemaining(state)===0||app.querySelector('#cpResumeAudioStatus'))return;
 const attempt=state;
 const controls=document.createElement('div');
 controls.className='cp-callout';
 controls.innerHTML='<p id="cpResumeAudioStatus" role="status"></p><button type="button" class="cp-button secondary" hidden>Retry listening audio</button>';
 app.querySelector('#cpListening').after(controls);
 const status=controls.querySelector('p'),retry=controls.querySelector('button');
 const buttons=[...app.querySelectorAll('[data-device-track]')];
 async function load(){
  retry.hidden=true;buttons.forEach(b=>b.disabled=true);
  status.textContent='Restoring listening audio. Your original countdown is still running.';
  const clips=await prepareStudyClips(mock.hoer_tracks.map(t=>t.s));
  if(store.blocked||state!==attempt||state.status!=='running'||!controls.isConnected)return;
  if(secondsRemaining(state)===0){updateTimer();return}
  preparedAudio=clips||null;
  buttons.forEach(b=>b.disabled=!preparedAudio);
  status.textContent=preparedAudio?'Listening audio is ready.':'Listening audio could not load. Reconnect and retry. Your original countdown is still running.';
  retry.hidden=Boolean(preparedAudio);
 }
 retry.onclick=load;
 void load();
}
function bindBundledPlayers(){
 const statuses=[...app.querySelectorAll('[data-track-status]')];
 const reset=(message='')=>statuses.forEach(x=>{x.textContent=message});
 app.querySelectorAll('[data-device-track]').forEach(button=>button.addEventListener('click',()=>{
  if(state?.status!=='running'||secondsRemaining(state)===0){updateTimer();return}
  const i=Number(button.dataset.deviceTrack),target=statuses[i],script=mock.hoer_tracks[i]?.s;
  if(!target||!script)return;
  stopListening();reset();
  const unavailable='Audio could not play. Try again or use untimed practice after this attempt.';
  const ok=playStudyClip(script,'de',{prepared:preparedAudio,onStatus:(message,phase)=>{target.textContent=phase==='error'?unavailable:message}});
  if(!ok)target.textContent=unavailable;
 }));
 app.querySelectorAll('[data-stop-track]').forEach(button=>button.addEventListener('click',()=>{stopListening();reset('Playback stopped.')}));
}
function writingHTML(){return mock.sw.map((part,i)=>`<section class="cp-panel cp-paper"><h2>Schreiben · Task ${i+1}</h2><p lang="de">${esc(part[0])}</p><label for="draft-${i}" class="cp-field">Your written answer</label><textarea id="draft-${i}" class="cp-draft" data-writing="${i}" placeholder="Write your German response here…" maxlength="12000">${esc(state.writing[i]||'')}</textarea><p class="cp-counter" id="wordcount-${i}">${(state.writing[i]||'').trim().split(/\s+/).filter(Boolean).length} words · Autosaved in this browser</p></section>`).join('')}
function modelCue(){return '@model/'+id+'\n'+String(mock?.spM??'').trim()}
function modelPlayback(){return hasStudyClip(modelCue())?`<div class="cp-row" role="group" aria-label="Speaking model playback"><button type="button" class="cp-button secondary" data-model-play="normal">Play model · Normal</button><button type="button" class="cp-button secondary" data-model-play="slow">Play model · Slow</button><button type="button" class="cp-button secondary" data-model-stop>Stop model</button></div><p data-model-status role="status" class="cp-muted">Generated study audio, not an official exam recording.</p>`:''}
function bindModelPlayback(){
 const status=app.querySelector('[data-model-status]');if(!status)return;
 app.querySelectorAll('[data-model-play]').forEach(button=>button.addEventListener('click',()=>{stopListening();if(!playStudyClip(modelCue(),'de',{slow:button.dataset.modelPlay==='slow',onStatus:text=>{status.textContent=text}}))status.textContent='Audio is unavailable. Read the model below.'}));
 app.querySelector('[data-model-stop]').addEventListener('click',()=>{stopListening();status.textContent='Playback stopped.'});
}
function speakingHTML(){return `<section class="cp-panel cp-paper"><h2>Sprechen · Speaking tasks</h2><p class="cp-muted">Practise aloud or with a partner. Optional microphone recording stays on this device unless you download it.</p>${[['Part 1 · Introduction',mock.spI],['Part 2 · Topic / cards',mock.spC],['Part 3 · Planning and requests',mock.spP],['Examiner questions',mock.spF]].map((x,i)=>`<div class="cp-divider"></div><h3>${esc(x[0])}</h3><p lang="de" ${i===4?'class="cp-muted"':''}>${esc(i<3?String(x[1]||'').split(/\s*Modell(?:-Dialog)?\s*[:.]/i)[0]:x[1])}</p>`).join('')}<div class="cp-divider"></div>${practice&&String(mock.spM??'').trim()?`<details><summary>Study the speaking model</summary>${modelPlayback()||'<p class="cp-muted">Read this model aloud or practise it with a partner.</p>'}<p lang="de">${esc(mock.spM)}</p></details>`:''}<h3>Optional personal recording</h3><div class="cp-recording"><button class="cp-button secondary" id="cpRecord">Start recording</button><button class="cp-button secondary" id="cpStopRecord" disabled>Stop recording</button><a class="cp-button secondary cp-hide" id="cpDownloadAudio" download="german-mock-speaking.webm">Download your audio</a></div><audio class="cp-hide" id="cpPlayback" controls></audio><p id="cpMicStatus" role="status" class="cp-muted">Microphone use requires browser permission. Recordings are not uploaded or backed up. Download yours before submitting or leaving the page.</p></section>`}
function updateCount(){
 const review=document.querySelector('#submitReview')
 if(review)review.textContent=(Object.keys(answerKey(mock)).length-countAnswers(state.answers))+' unanswered · '+state.flags.length+' flagged · '+state.writing.filter(x=>x.trim()).length+' of 2 writing drafts started'
 const x=document.querySelector('#cpAnswered');if(x)x.textContent=countAnswers(state.answers)+' / '+Object.keys(answerKey(mock)).length+' questions answered'}
function updateTimer(){if(store.blocked||!clockOn())return;if(!state||state.status!=='running'){clearInterval(timerId);return}const left=secondsRemaining(state);const out=document.querySelector('#cpClock');if(out){out.textContent=timeText(left);out.classList.toggle('urgent',left<=300)}if(left===0)submitExam(true)}
function restoreControls(){for(const el of document.querySelectorAll('input[data-answer]'))el.addEventListener('change',()=>{if(state.status!=='running'||(clockOn()&&secondsRemaining(state)===0)){updateTimer();return}state.answers[el.dataset.answer]=Number(el.value);save();updateCount()});for(const el of document.querySelectorAll('textarea[data-writing]'))el.addEventListener('input',()=>{if(state.status!=='running'||(clockOn()&&secondsRemaining(state)===0)){updateTimer();return}let i=+el.dataset.writing;state.writing[i]=el.value;save()});document.querySelector('#cpSubmit').onclick=()=>{if(confirm(`Submit now? ${Object.keys(answerKey(mock)).length-countAnswers(state.answers)} marked questions unanswered; ${state.flags?.length||0} flagged. Answers will be locked.`))submitExam(clockOn()&&secondsRemaining(state)===0)};document.querySelectorAll('audio').forEach(a=>a.addEventListener('error',()=>{const t=a.closest('.cp-listening-group')?.querySelector('[id^="audioHelp-"]');if(t)t.textContent='The matched recording could not load. Try again or use the transcript.'}));document.querySelectorAll('audio').forEach(a=>a.addEventListener('play',()=>document.querySelectorAll('audio').forEach(b=>{if(a!==b)b.pause()})));setupRecorder()}
function renderExam(){if(state.status!=='running'){renderResults();return}if(clockOn()&&secondsRemaining(state)===0){submitExam(true);return}app.innerHTML=`${nav()}<section class="cp-hero"><span class="cp-pill">${level} · MOCK ${String(test).padStart(2,'0')} · ${practice?(clockOn()?'TIMED TRANSCRIPT PRACTICE':'STUDY MODE'):'TIMED SESSION'}</span><h1>${esc(mock.theme)}</h1><p>Finish all four skill sections before submitting. Your answers and writing are stored locally.</p></section><div class="cp-toolbar mock-clock-toolbar" aria-label="Exam timer and progress"><div><small class="cp-muted">Time remaining</small><div class="cp-time" id="cpClock" role="timer" tabindex="-1" aria-label="Time remaining" aria-live="off">${clockOn()?timeText(secondsRemaining(state)):'Untimed'}</div></div><div><div id="cpAnswered" role="status"></div><small class="cp-muted">${practice?(clockOn()?'Transcript practice · no pause':'Study mode · no countdown'):'A1/A2 practice · no pause'}</small></div>${practice&&!clockOn()?`<button type="button" class="cp-button secondary" id="cpEnableClock">Start ${durationMinutes(level)}-min timer</button>`:''}<a class="cp-button secondary" href="#cpFinish">Jump to finish ↓</a></div>${pacing(true)}<h2 id="cpReading">Lesen · Reading</h2>${readingHTML()}<p><a class="cp-button" href="#cpListening">Continue to Listening →</a></p><h2 id="cpListening">Hören · Listening</h2>${listeningHTML()}<p><a class="cp-button" href="#cpWriting">Continue to Writing →</a></p><h2 id="cpWriting">Schreiben · Writing</h2>${writingHTML()}<p><a class="cp-button" href="#cpSpeaking">Continue to Speaking →</a></p><h2 id="cpSpeaking">Sprechen · Speaking</h2>${speakingHTML()}<section class="cp-panel" id="cpFinish"><h2>Finish your mock test</h2><p>Download any speaking recording before submitting—it cannot be recovered after leaving this page.</p><p id="submitReview" class="cp-callout"></p><p>Review unanswered questions. Submitting ends the countdown and reveals the supplied practice answer keys.</p><p class="cp-row"><button class="cp-button" id="cpSubmit">Submit ${practice?'study attempt':'timed mock test'}</button><a class="cp-button secondary" href="#cpReading">Back to first question ↑</a></p><p class="cp-muted" id="cpNotice" role="status"></p></section>`;
 restoreControls();bindModelPlayback();disposeVoiceChoice();disposeVoiceChoice=mountVoiceChoice(app.querySelector(".voice-v191-panel"));if(siteTracksOnly())bindBundledPlayers();else bindVoicePlayers(app,mock.hoer_tracks,{practice});setupSteps();setupQuestionNavigator(state,()=>{save();updateCount()});app.oninput=updateCount;updateCount();updateTimer();clearInterval(timerId);if(clockOn()&&state.status==='running')timerId=setInterval(updateTimer,500);
 const enable=document.querySelector('#cpEnableClock');if(enable)enable.onclick=()=>{
  if(!confirm('Start the '+durationMinutes(level)+'-minute countdown? Your current answers are kept. When time runs out, the attempt submits automatically.'))return;
  const start=now();state.practiceClockStartedAt=start;state.deadline=start+durationMinutes(level)*60000;
  if(!save()){state.practiceClockStartedAt=null;state.deadline=null;return}
  enable.remove();app.querySelector('.cp-hero .cp-pill').textContent=level+' · MOCK '+String(test).padStart(2,'0')+' · TIMED TRANSCRIPT PRACTICE';
  app.querySelector('#cpAnswered').nextElementSibling.textContent='Transcript practice · no pause';
  updateTimer();timerId=setInterval(updateTimer,500);document.querySelector('#cpClock')?.focus();
 };

}
function setupSteps(){
 const names=['Reading','Listening','Writing','Speaking'];const labels=['Lesen','Hören','Schreiben','Sprechen'];
 const headings=names.map(n=>document.querySelector('#cp'+n));const finish=document.querySelector('#cpFinish');const pacing=document.querySelector('.v17-pacing');
 const steps=headings.map((h,i)=>{const section=document.createElement('div');section.className='online-step';section.id='online-step-'+i;h.before(section);let el=h;const end=headings[i+1]||finish;while(el&&el!==end){const next=el.nextElementSibling;section.append(el);el=next}if(i===3)section.append(finish);return section});
 const tabs=document.createElement('nav');tabs.className='online-tabs';tabs.setAttribute('aria-label','Exam sections');tabs.innerHTML=names.map((n,i)=>`<button type="button" data-step="${i}"><span>${i+1} · ${n}</span><small>${budgets()[i]} min budget</small></button>`).join('');pacing.replaceWith(tabs);
 const previous=document.createElement('button');previous.className='cp-button secondary';previous.type='button';previous.textContent='← Previous section';previous.id='onlinePrev';
 const footer=document.createElement('div');footer.className='online-step-footer';footer.append(previous);const status=document.createElement('p');status.id='onlineStepStatus';status.setAttribute('role','status');footer.append(status);steps[0].parentNode.append(footer);
 let current=0;function show(i,focus=true){stopListening();if(clockOn()&&secondsRemaining(state)===0){updateTimer();return}current=Math.min(3,Math.max(0,i));if(state.status!=='running')return;steps.forEach((sec,j)=>{sec.hidden=j!==current;if(j!==current)sec.querySelectorAll('audio').forEach(a=>a.pause())});tabs.querySelectorAll('button').forEach((b,j)=>{b.setAttribute('aria-current',j===current?'step':'false')});previous.disabled=current===0;status.textContent=`Section ${current+1} of 4 · ${names[current]} (${labels[current]})`;state.activeSection=current;save();if(focus){tabs.scrollIntoView({block:'start'});headings[current].setAttribute('tabindex','-1');headings[current].focus({preventScroll:true})}}
 tabs.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>show(i));previous.onclick=()=>show(current-1);
 steps.forEach((sec,i)=>sec.querySelectorAll('a[href^="#cp"]').forEach(a=>{const target=names.indexOf(a.hash.slice(3));if(target>=0)a.onclick=e=>{e.preventDefault();show(target)}}));
 const jump=document.querySelector('.cp-toolbar a[href="#cpFinish"]');if(jump){jump.textContent='Review & submit →';jump.onclick=e=>{e.preventDefault();show(3);finish.scrollIntoView({block:'start'})}}
 show(Number.isInteger(state.activeSection)?state.activeSection:0,false);
}
function setupRecorder(){const start=document.querySelector('#cpRecord'),stop=document.querySelector('#cpStopRecord'),out=document.querySelector('#cpMicStatus'),play=document.querySelector('#cpPlayback'),download=document.querySelector('#cpDownloadAudio');if(!start)return;
 start.onclick=async()=>{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){out.textContent='Microphone recording is not supported on this device or browser.';return}start.disabled=true;
 const epoch=++micEpoch;
 try{
 const input=await navigator.mediaDevices.getUserMedia({audio:true});
 if(epoch!==micEpoch||store.blocked||!start.isConnected||state?.status!=='running'||(clockOn()&&secondsRemaining(state)===0)){
  input.getTracks().forEach(t=>t.stop());updateTimer();return
 }
 micStream=input;if(micUrl){URL.revokeObjectURL(micUrl);micUrl=null};micChunks=[];recording=new MediaRecorder(micStream);recording.ondataavailable=e=>{if(e.data?.size)micChunks.push(e.data)};recording.onstop=()=>{
 input.getTracks().forEach(t=>t.stop());
 if(epoch!==micEpoch||!start.isConnected)return;
 start.disabled=false;
 const type=micChunks[0]?.type||'audio/webm';const blob=new Blob(micChunks,{type});micUrl=URL.createObjectURL(blob);play.src=micUrl;play.classList.remove('cp-hide');download.href=micUrl;download.download='german-mock-'+id+'-speaking.'+(type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm');download.classList.remove('cp-hide');micStream?.getTracks().forEach(t=>t.stop());out.textContent='Recording ready. Play it or download it; recordings are not uploaded or stored in your browser backup.'};recording.start();start.disabled=true;stop.disabled=false;out.textContent='Recording in progress. Press Stop when finished.'}catch{if(epoch!==micEpoch)return;cleanRecord();start.disabled=false;out.textContent='Microphone permission was denied or recording could not start.'}};
 stop.onclick=()=>{if(recording?.state==='recording'){recording.stop();stop.disabled=true}}
}
function submitExam(expired){if(store.blocked||state?.status!=='running')return;stopListening();state.status=expired||(clockOn()&&secondsRemaining(state)===0)?'expired':'submitted';state.endedAt=now();clearInterval(timerId);document.querySelectorAll('audio').forEach(a=>a.pause());cleanRecord();renderResults();save()}
function scoreGrid(g){let a=state.selfScores||{};return `<div class="cp-results-grid"><div><small>Reading</small><br><strong>${g.readCorrect}/${g.readTotal}</strong><br><span>${g.readingPoints.toFixed(1)} / 25 normalized points</span></div><div><small>Listening</small><br><strong>${g.listenCorrect}/${g.listenTotal}</strong><br><span>${g.listeningPoints.toFixed(1)} / 25 normalized points</span></div><div><small>Writing (self assessed)</small><br><strong>${Number.isInteger(a.writing)?a.writing+' / 25':'Pending / 25'}</strong></div><div><small>Speaking (self assessed)</small><br><strong>${Number.isInteger(a.speaking)?a.speaking+' / 25':'Pending / 25'}</strong></div></div>`}
function scoreStatus(g){let a=state.selfScores||{};if(!Number.isInteger(a.writing)||!Number.isInteger(a.speaking))return `<strong>Provisional receptive-skills result: ${(g.readingPoints+g.listeningPoints).toFixed(1)} / 50.</strong> Provide separate writing and speaking self-scores to calculate a practice total.`;let written=g.readingPoints+g.listeningPoints+a.writing;let total=written+a.speaking;let pass=total>=60&&(level!=='A2'||written>=45&&a.speaking>=15);return `<strong class="cp-outcome ${pass?'ok':'bad'}">${total.toFixed(1)} / 100 practice points · ${pass?'Meets the supplied practice threshold':'Below the supplied practice threshold'}</strong><p class="cp-muted">${level==='A2'?`Written ${written.toFixed(1)}/75 (source threshold 45) · Speaking ${a.speaking}/25 (source threshold 15).`:'A1 source threshold 60/100.'} This is a self-assessed, non-official simulation; it cannot determine certification readiness.</p>`}
function readingRationale(part,index){
 const entry=part.rationales?.[index];
 if(!Array.isArray(entry)||entry.length!==2||
    !entry.every(value=>typeof value==='string'&&value.trim())||
    !part.source?.includes(entry[0]))return '';
 return `<div class="cp-callout cp-reading-clue" lang="en"><p><strong>Reading clue:</strong> <q lang="de">${esc(entry[0])}</q></p><p>${esc(entry[1])}</p></div>`;
}
function listeningRationale(part, index){
 const evidence=part.evidence?.[index];
 if(!evidence)return '';
 const clue=listeningFeedback(part.questions[index][0],part.transcript,evidence);
 if(!clue)return `<p class="cp-muted">Heard in script: <span lang="de">${esc(evidence)}</span></p>`;
 return `<div class="cp-callout" data-listening-clue><p lang="de">${esc(clue.before)}<strong>${esc(evidence)}</strong>${esc(clue.after)}</p><p lang="en">${esc(clue.tip)}</p></div>`;
}
function answerReview(){
 const parts=[
  ...readingParts(mock).map((p,i)=>({title:p[0],source:p[1],questions:p[2],prefix:'r-'+i,rationales:mock.readingRationales?.[i]})),
  ...listeningParts(mock).map((p,i)=>({title:'Listening · '+p[0],questions:p[3],prefix:'h-'+i,transcript:p[2],evidence:mock.hoer_tracks[i].evidence})),
 ];
 return parts.map(p=>{
  const source=p.transcript||p.source;
  return `<details><summary>${esc(p.title)}</summary>${p.transcript?'<div data-review-track></div>':''}${source?`<p class="cp-source" lang="de">${esc(source)}</p>`:''}<ol>${p.questions.map((q,i)=>{
   const k=p.prefix+'-'+i,selected=state.answers[k],correct=q[2];
   return `<li><p lang="de"><strong>${esc(q[0])}</strong></p><p>Your answer: ${Number.isInteger(selected)?esc(q[1][selected]):'Unanswered'} · <span class="cp-key">Practice key: ${esc(q[1][correct])}</span> ${selected===correct?'✓':''}</p>${readingRationale(p,i)}${listeningRationale(p,i)}</li>`;
  }).join('')}</ol></details>`;
 }).join('');
}
async function routeNextMock(link){
 if(test>=50||!link)return;
 const next=test+1, dest=`/German-Pocket-Teacher/certification/mock/?level=${level}&test=${next}`;
 const set=untimed=>{link.href=dest+(untimed?'&mode=practice':'');link.textContent=`Next ${level} ${untimed?'transcript practice':'timed mock'} →`};
 if(practice){set(true);return}
 try{
  const response=await pagesFetch('/German-Pocket-Teacher/data/mock-audio-coverage.json');
  if(!response.ok)return;
  const json=await response.json(), row=json?.papers?.[level.toLowerCase()+'-'+next];
  if(!row||!Number.isInteger(row.total)||row.total<=0||!Number.isInteger(row.indexed)||row.indexed<0||row.indexed>row.total)return;
  set(row.indexed!==row.total);
 }catch{/* The level catalogue remains available if status can't be checked. */}
}
function renderResults(){let g=grade(mock,state.answers);let expired=state.status==='expired';app.innerHTML=`${nav()}<section class="cp-hero"><span class="cp-pill">${level} · MOCK ${String(test).padStart(2,'0')}</span><h1>${expired?'Time expired — answers submitted':practice?(clockOn()?'Your timed transcript practice is submitted':'Your study attempt is submitted'):'Your timed mock is submitted'}</h1><p>${esc(mock.theme)} · Submitted ${new Date(state.endedAt||now()).toLocaleString()} · The practice answer keys and listening transcripts are now available for review.</p></section><section class="cp-panel"><h2>Practice results (not an official exam score)</h2>${practice&&clockOn()?'<p>Timed transcript practice: reading the listening scripts is allowed. This is not an audio-only mock score.</p>':''}<div class="cp-callout cp-alert">Listening questions use linked playback scripts. Reading keys and notices have been corrected and revised. Full independent linguistic and assessment review is still pending. Reading and listening are normalized to 25 points per section, and productive skills need separate human/learner assessment before any total can be calculated.</div><div style="margin:1rem 0">${scoreGrid(g)}</div><p id="cpOverall" class="cp-result" role="status">${scoreStatus(g)}</p><div class="cp-divider"></div><h3>Writing and speaking self-assessment</h3><p>Only use these entries after reviewing the original model answers and, ideally, receiving feedback from a teacher or partner.</p><div class="cp-grid"><label class="cp-field">Writing (0–25)<input id="cpWritingScore" type="number" min="0" max="25" step="1" placeholder="Not yet rated" value="${Number.isInteger(state.selfScores?.writing)?state.selfScores.writing:''}"></label><label class="cp-field">Speaking (0–25)<input id="cpSpeakingScore" type="number" min="0" max="25" step="1" placeholder="Not yet rated" value="${Number.isInteger(state.selfScores?.speaking)?state.selfScores.speaking:''}"></label></div><p id="cpScoreNotice" role="status"></p><button class="cp-button secondary" id="cpSaveScore">Save self-assessment</button></section><section class="cp-panel cp-paper"><h2>Your writing and supplied models</h2>${mock.sw.map((p,i)=>`<h3>Task ${i+1}</h3><p lang="de">${esc(p[0])}</p><p class="cp-source" lang="de">${esc(state.writing[i]||'No answer submitted')}</p><details><summary>Reveal supplied model response</summary><p lang="de">${esc(p[1])}</p></details>`).join('')}</section><section class="cp-panel cp-paper"><h2>Speaking review</h2><p lang="de">${esc(mock.spI)}</p><p lang="de">${esc(mock.spC)}</p><p lang="de">${esc(mock.spP)}</p><details><summary>Supplied dialogue model</summary>${modelPlayback()}<p lang="de">${esc(mock.spM)}</p></details></section><section class="cp-panel cp-paper"><h2>Practice answer keys and listening transcripts</h2><p>Listening has been rebuilt from script-linked questions. Reading notices and selected answer keys have been revised; other questions and productive skills retain their earlier review status. Independent teacher review is still required. Each section can be expanded.</p>${mock.readingRationales?`<p>New in this paper: each reading answer has an exact clue and an English explanation. <a href="/German-Pocket-Teacher/certification/roadmap/retest/#${level.toLowerCase()}">Practise a fresh reading text after review</a>.</p>`:''}<div class="cp-results-list">${answerReview()}</div></section><section class="cp-panel cp-paper" id="cpFlagReview"><h2>Flag a questionable question</h2><p>If an option, script or key seems wrong, save a private report for editorial review. Reports stay in this browser until you export them; they are not sent to a server.</p><label class="cp-field" for="cpFlagQuestion">Question or section</label><input id="cpFlagQuestion" type="text" maxlength="100" placeholder="e.g. Listening part 2, question 3" style="width:100%;padding:.75rem;border:1px solid #aeb6ce;border-radius:.6rem"><label class="cp-field" for="cpFlagText">Explain the issue</label><textarea id="cpFlagText" class="cp-draft" maxlength="2000" placeholder="Describe the confusing answer key, unnatural German, or audio mismatch…"></textarea><div class="cp-row"><button class="cp-button secondary" id="cpFlagSave">Save issue locally</button><button class="cp-button secondary" id="cpFlagExport">Download issue reports</button></div><p id="cpFlagStatus" class="cp-muted" role="status"></p></section><section class="cp-panel cp-paper"><h2>Continue preparing</h2><p><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/dashboard/?level=${level}&test=${test}#mistakes">Revise your missed questions →</a></p><p class="cp-row"><a class="cp-button" id="cpNext" href="/German-Pocket-Teacher/certification/academy/?level=${level}#online-mocks">${test<50?`Choose your next ${level} mock →`:`Return to all ${level} mocks →`}</a><a class="cp-button secondary" href="/German-Pocket-Teacher/certification/academy/?level=${level}#online-mocks">${level} online mock library</a></p><p><button class="cp-button danger" id="cpRetry">Delete this attempt and retry</button></p><p class="cp-muted">Resetting erases this mock's saved answers, written drafts, timer and self-scores. Other learning progress is retained.</p><p class="cp-row"><a href="/German-Pocket-Teacher/resources/">Download your saved progress JSON</a><a href="/German-Pocket-Teacher/certification/original/${level}/">Legacy original paper folder (old audio; use updated exam above)</a></p></section>`;
 bindModelPlayback();
 app.querySelectorAll('[data-review-track]').forEach((el,i)=>reviewPlayer(el,mock.hoer_tracks[i].s,preparedAudio));
 routeNextMock(document.querySelector('#cpNext'));
 document.querySelector('#cpSaveScore').onclick=()=>{let writing=document.querySelector('#cpWritingScore').value, speaking=document.querySelector('#cpSpeakingScore').value;let accept=x=>x===''?null:(Number.isInteger(+x)&&+x>=0&&+x<=25?+x:undefined);let w=accept(writing),s=accept(speaking);if(w===undefined||s===undefined){document.querySelector('#cpScoreNotice').textContent='Enter a whole number from 0 to 25, or leave an unassessed skill blank.';return}state.selfScores={writing:w,speaking:s};const stored=save();document.querySelector('#cpOverall').innerHTML=scoreStatus(g);document.querySelector('#cpScoreNotice').textContent=stored?'Self-assessment saved in this browser.':'Self-assessment not saved. Retry before leaving.'};
 const reportKey='pocket2:certification:reports:'+id;
 document.querySelector('#cpFlagSave').onclick=()=>{const issue=document.querySelector('#cpFlagText').value.trim(),location=document.querySelector('#cpFlagQuestion').value.trim();const msg=document.querySelector('#cpFlagStatus');if(!issue||!location){msg.textContent='Identify the section/question and describe the issue.';return}let reports=[];try{reports=JSON.parse(localStorage.getItem(reportKey)||'[]')}catch{}if(!Array.isArray(reports))reports=[];reports.push({level,test,section:location,description:issue,date:new Date().toISOString(),status:'unreviewed_learner_report'});try{localStorage.setItem(reportKey,JSON.stringify(reports));msg.textContent='Saved locally. Download the reports to share with an editor.';document.querySelector('#cpFlagText').value=''}catch{msg.textContent='Browser storage unavailable.'}};
 document.querySelector('#cpFlagExport').onclick=()=>{let reports=[];try{reports=JSON.parse(localStorage.getItem(reportKey)||'[]')}catch{}if(!Array.isArray(reports)||!reports.length){document.querySelector('#cpFlagStatus').textContent='No issue reports have been saved for this paper.';return}const blob=new Blob([JSON.stringify({app:'german-pocket-teacher',paper:id,reports},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`german-pocket-teacher-${id}-issues.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 const getHistory=()=>{try{const v=JSON.parse(localStorage.getItem(historyKey)||'[]');return Array.isArray(v)?v.filter(x=>Number.isFinite(x.endedAt)&&Number.isFinite(x.points)&&x.points>=0&&x.points<=50).slice(0,20):[]}catch{return []}};
 const history=document.createElement('section');history.className='cp-panel genesis-history';history.innerHTML='<h2>Previous attempts on this device</h2>';const ol=document.createElement('ol');for(const a of getHistory()){const li=document.createElement('li');li.textContent=`${new Date(a.endedAt).toLocaleString()} · ${a.points.toFixed(1)} / 50 auto-marked`;ol.append(li)}if(ol.children.length)history.append(ol);else history.insertAdjacentHTML('beforeend','<p>No previous attempts recorded.</p>');app.append(history);
 const retry=document.querySelector('#cpRetry');retry.textContent='Archive score and start a new attempt';retry.closest('p').nextElementSibling.textContent='The current auto-marked score is kept in history (up to 20). Export a backup first if you want to retain written drafts.';
 retry.onclick=()=>{if(confirm('Archive this score and start again? Export a backup first to preserve drafts.')){try{if(!store.remove(()=>localStorage.setItem(historyKey,JSON.stringify([{endedAt:state.endedAt||now(),points:g.readingPoints+g.listeningPoints},...getHistory()].slice(0,20)))))return}catch{alert('Storage unavailable. Current attempt has not been reset.');return}stopListening();preparedAudio=null;state=null;startScreen();window.scrollTo({top:0})}};
}
async function loadPaper(){
  const path='/German-Pocket-Teacher/data/exams/'+id+'.json';
  // Retry only the read. Do not start a timer or replay a submission.
  for(let attempt=0;attempt<2;attempt++){
    const abort=new AbortController();
    const limit=setTimeout(()=>abort.abort(),9000);
    try{
      const response=await pagesFetch(path,{signal:abort.signal,cache:attempt?'reload':'default'});
      if(!response.ok){
        if(response.status>=400&&response.status<500&&![408,429].includes(response.status))
          break;
        throw Error('Paper request returned '+response.status);
      }
      const paper=await response.json();
      if(paper?.lvl!==level||paper.n!==test||!Array.isArray(paper.hoer_tracks))
        throw Error('Unexpected exam paper');
      return paper;
    }catch(error){
      if(attempt)throw error;
      console.warn('Retrying the exam paper request',id,error.message);
    }finally{
      clearTimeout(limit);
    }
    await new Promise(resolve=>setTimeout(resolve,350));
  }
  throw Error('Exam paper unavailable');
}
async function boot(){
  await audioReady;

  if(!valid){
    app.innerHTML='<div class="cp-panel"><h1>Choose an A1 or A2 mock</h1><a class="cp-button" href="/German-Pocket-Teacher/certification/">Open exam packages</a></div>';
    return;
  }
  try{
    mock=await loadPaper();
    state=loadState();
    if(store.blocked)return;
    if(!state)startScreen();
    else if(clockOn()&&state.status==='running'&&secondsRemaining(state)===0)submitExam(true);
    else if(state.status==='running'){renderExam();restoreListeningAudio()}
    else renderResults();
  }catch(error){
    console.error('Mock exam could not open',id,error.name,error.message);
    app.innerHTML='<section class="cp-panel"><h1>Could not open this mock exam</h1><p role="alert">Check your connection and try again. A timed attempt already in progress keeps its original deadline.</p><div class="cp-row"><button class="cp-button" type="button" id="retryPaper">Try again</button><a href="/German-Pocket-Teacher/certification/">Back to exam packages</a></div></section>';
    app.querySelector('#retryPaper').onclick=()=>location.reload();
  }
}
document.addEventListener('visibilitychange',updateTimer);
window.addEventListener('pageshow',updateTimer);
boot();


window.addEventListener('pageshow',e=>{if(e.persisted&&!store.blocked&&state?.status==='running'){
 const record=app.querySelector('#cpRecord');
 if(record){record.disabled=false;app.querySelector('#cpStopRecord').disabled=true;app.querySelector('#cpMicStatus').textContent='Ready to record again.'}
 app.querySelector('#cpResumeAudioStatus')?.parentElement.remove();restoreListeningAudio()}});
window.addEventListener('pagehide',()=>{stopListening();preparedAudio=null;disposeVoiceChoice();cleanRecord();if(micUrl)URL.revokeObjectURL(micUrl)});
