import {$,h,data,params,level,levels,activeLevel,get,set,sectionHead,linkGermanWords,listen,icon,message} from './core.js';

// V14: 500 entries per domain in 50 ten-sentence chapters; original first five chapters
// are preserved. New practice variants are not independently authored dictionary words.
const host=$('#app');
const url=(l,id)=>'/German-Pocket-Teacher/domains/?level='+encodeURIComponent(l)+(id?'&domain='+encodeURIComponent(id):'');
const key=(d,s)=>'domain:'+d.id+':'+s;
const scenesPerDomain=50;
const sentencesPerScene=10;
const fineNote='500 practice entries per domain: 50 retained contextual examples plus 450 structured connection or quotation variants. Generated variants require human German-language editorial review and are not new verified dictionary headwords.';
const escapeWord=linkGermanWords;
function levelBar(l){return '<nav class="leveltabs" aria-label="Choose a domain level">'+levels.map(x=>'<a '+(x===l?'aria-current="page"':'')+' href="'+url(x)+'">'+x+'</a>').join('')+'</nav>'}
function done(d,s){if(s==='sentences' && d.sentenceCount>=500)return get(key(d,'done:sentences-v14'),false)===true;return get(key(d,'done:'+s),false)===true}
function domainsCount(d){return ['sentences','reading','listening','writing','speaking'].filter(s=>done(d,s)).length}
function intro(d){return '<span class="pill">'+h(d.level)+'</span><h2>'+h(d.title)+'</h2><p>'+h(d.description)+'</p>'}

function directory(items,l){
 const group=items.filter(x=>x.level===l);
 host.innerHTML=sectionHead('DOMAIN ACADEMY','500 sentences per domain','Choose among 36 real-life themes. Each domain now has 50 chapters of ten sentences, bilingual vocabulary, reading, device-voice listening, writing and speaking.')+levelBar(l)+
  '<div class="domain-summary paper"><strong>9 domains · 4,500 entries at '+l+'</strong><p class="fine">18,000 practice entries across A1–B2 (50 retained + 450 generated per domain). The expanded material has not received independent linguistic review; it is not an 18,000-headword dictionary.</p></div>'+ 
  '<label class="field domain-search">Search domain titles and descriptions <input type="search" id="findDomain" placeholder="e.g. travel, technology, education" autocomplete="off"></label><div class="domain-grid" id="domainCards"></div><p class="fine">'+fineNote+'</p>';
 function draw(){const q=$('#findDomain').value.toLocaleLowerCase('en');const show=group.filter(x=>(x.title+' '+x.description).toLocaleLowerCase('en').includes(q));
  $('#domainCards').innerHTML=show.length?show.map(d=>'<a class="domain-card paper" href="'+url(l,d.id)+'">'+intro(d)+'<p class="domain-stat"><b>500</b> German practice entries · <b>50</b> chapters · <b>10</b> vocabulary focuses</p><div class="domain-progress"><progress aria-label="'+h(d.title)+' learning sections completed" max="5" value="'+domainsCount(d)+'"></progress><small>'+domainsCount(d)+' / 5 learning sections practised</small></div><span class="textlink">Open domain →</span></a>').join(''):'<p class="empty">No domains match this search.</p>';
 }
 $('#findDomain').addEventListener('input',draw);draw();
}
function progressPanel(d){const sections=[['sentences','Sentence bank'],['reading','Reading'],['listening','Listening'],['writing','Writing'],['speaking','Speaking']];return '<div class="domain-progressbar paper" id="domainProgress"><div><b>'+domainsCount(d)+' / 5 practice sections completed</b><p class="fine">On-device progress only. Writing and speaking use self-review, not automatic language scoring.</p></div><progress max="5" value="'+domainsCount(d)+'" aria-label="Domain progress"></progress><div class="domain-checks">'+sections.map(([s,label])=>'<span>'+ (done(d,s)?'✓ ':'○ ')+label+'</span>').join('')+'</div></div>'}
function refreshProgress(d){const old=$('#domainProgress');if(!old)return;const wrap=document.createElement('div');wrap.innerHTML=progressPanel(d);old.replaceWith(wrap.firstElementChild)}
function markDone(d,skill,label){if(set(key(d,'done:'+skill),true)){refreshProgress(d);message(label+' recorded on this device.');return true}message('Your browser could not save progress.');return false}
function headings(d){return '<nav class="domain-jump" aria-label="Study domain activities"><a href="#domainVocabulary">Vocabulary</a><a href="#domainSentences">500 sentences</a><a href="#domainReading">Reading</a><a href="#domainListening">Listening</a><a href="#domainWriting">Writing</a><a href="#domainSpeaking">Speaking</a></nav>'}
function vocabSection(d){return '<section class="paper domain-section" id="domainVocabulary"><div class="domain-sectionhead"><div><p class="eyebrow">01 · VOCABULARY</p><h2>Ten words and expressions to practise</h2></div><span class="pill">10 focus items</span></div><p class="fine">Select “Show meaning” to reveal a translation. “Look up” opens the full searchable dictionary, which may not yet have an exact entry.</p><div class="domain-vocab">'+d.glossary.map((w,i)=>'<article class="domain-vocab-card"><strong lang="de">'+h(w.de)+'</strong><p id="meaning-'+i+'" class="muted" hidden>'+h(w.en)+'</p><div class="actions"><button type="button" data-vocab="'+i+'" aria-expanded="false" aria-controls="meaning-'+i+'">Show meaning</button>'+listen(w.de,'Hear word')+'<a class="textlink" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(w.de)+'">Look up</a></div></article>').join('')+'</div></section>'}
function sentenceSection(d){return '<section class="paper domain-section" id="domainSentences"><div class="domain-sectionhead"><div><p class="eyebrow">02 · SENTENCE BANK</p><h2>500 bilingual entries · 50 chapters</h2></div><span class="pill">500 entries</span></div><p>Study ten at a time. The original fifty occupy Chapters 1–5; additional structured practice starts at Chapter 6. Mark a set practised to unlock <strong>Continue to the next ten</strong> at the bottom. Your previous completion record is retained.</p><div class="domain-scene-nav"><button type="button" id="scenePrev">← Previous scene</button><strong id="sceneLabel" aria-live="polite" tabindex="-1"></strong><button type="button" id="sceneNext">Next scene →</button></div><label class="field domain-scene-picker">Jump to any chapter <select id="sceneJump" aria-label="Choose one of 50 sentence chapters">' + Array.from({length:scenesPerDomain},(_,i)=>'<option value="'+i+'">Chapter '+(i+1)+' · '+(i*10+1)+'–'+(i*10+10)+'</option>').join('') + '</select></label><div id="sceneCards" tabindex="-1"></div><details class="domain-scene-practice" id="sceneMini"><summary>Optional checkpoint · translate one sentence into German</summary><p id="sceneRecallPrompt"></p><label class="field">Your German answer <textarea id="sceneRecallInput" lang="de" spellcheck="true" rows="2" maxlength="700" placeholder="Schreibe den Satz auf Deutsch…"></textarea></label><div class="actions"><button type="button" class="primary" id="sceneRecallCheck">Check answer</button></div><p id="sceneRecallFeedback" role="status" aria-live="polite"></p></details><div class="domain-scene-completion" id="sceneCompletion"><div class="domain-scene-completion-copy"><span class="domain-scene-counter" id="sceneCounter">0 of 50 chapters practised</span><p id="sceneStatus" role="status" aria-live="polite"></p></div><button class="primary" type="button" id="scenePractised">✓ I&apos;ve practised these 10 sentences</button><nav class="domain-scene-end-nav" aria-label="Continue after this set of ten sentences"><button type="button" id="sceneBackBottom">← Previous 10</button><button class="primary scene-advance" type="button" id="sceneContinue" hidden>Continue to next 10 →</button><a class="button primary scene-advance" id="sceneNextSkill" href="#domainReading" hidden>Continue to reading →</a><a class="button scene-advance" id="sceneNextChapter" hidden>Next domain →</a></nav></div></section>'}
function quizMarkup(questions,scope){return '<div class="domain-quiz" id="quiz-'+scope+'">'+questions.map((q,i)=>'<fieldset class="question domain-question" data-qi="'+i+'"><legend>'+h(q.q)+'</legend>'+(scope==='reading'?'<div class="question-source" lang="de">'+h(q.de)+'</div>':'<p class="fine">Listen to the numbered sentence in the audio before checking.</p>')+'<div class="choices">'+q.options.map((s,j)=>'<button type="button" data-choice="'+j+'" aria-pressed="false">'+h(s)+'</button>').join('')+'</div><div class="actions answer-actions"><button type="button" class="primary tiny" data-check disabled>Check answer</button></div><p class="feedback" role="status" aria-live="polite"></p></fieldset>').join('')+'</div>'}
function readingSection(d){return '<section class="paper domain-section" id="domainReading"><p class="eyebrow">03 · READING</p><h2>Read a connected scene</h2><p class="fine">Ten German sentences form a short contextual text. Review the text and check all three comprehension questions.</p><div class="v10-copy reading-content" lang="de">'+escapeWord(d.reading.de)+'</div><div class="actions">'+listen(d.reading.de,'Listen with device German voice')+'</div><details><summary>Show full English meaning</summary><p>'+h(d.reading.en)+'</p></details><h3>Reading check</h3>'+quizMarkup(d.reading.questions,'reading')+'<p id="readingState" class="v10-save-status" role="status"></p></section>'}
function listeningSection(d){return '<section class="paper domain-section" id="domainListening"><p class="eyebrow">04 · LISTENING</p><h2>Listen, understand, check</h2><p>If the academy clip is available, listen before revealing the transcript. Otherwise, read the transcript for untimed practice.</p><button type="button" class="listen" data-say="'+h(d.listening.de)+'">▶ Play German voice</button><details><summary>Reveal German transcript and English meaning</summary><div class="reading-content" lang="de">'+escapeWord(d.listening.de)+'</div><p class="muted">'+h(d.listening.en)+'</p></details><h3>Listening check</h3>'+quizMarkup(d.listening.questions,'listening')+'<p id="listeningState" class="v10-save-status" role="status"></p></section>'}
function writingSection(d){return '<section class="paper domain-section" id="domainWriting"><p class="eyebrow">05 · WRITING</p><h2>Write a response</h2><p>'+h(d.writing.prompt)+'</p><p class="fine">Suggested length: '+h(d.writing.goal)+'. There is no automated grammar grading: check vocabulary, verb position, spelling and whether you answered the prompt.</p><label class="field">Your German writing <textarea id="domainDraft" class="v10-draft" maxlength="9000" rows="8" placeholder="Begin writing in German…" spellcheck="true" lang="de"></textarea></label><div class="actions"><button type="button" class="primary" id="domainSaveDraft">Save writing draft</button><span id="domainWords" class="fine">0 words</span></div><p id="domainDraftState" class="v10-save-status" role="status"></p></section>'}
function speakingSection(d){return '<section class="paper domain-section" id="domainSpeaking"><p class="eyebrow">06 · SPEAKING</p><h2>Speak, record and review</h2><p>'+h(d.speaking.prompt)+'</p><p class="fine">Suggested duration: '+h(d.speaking.goal)+'. Pronunciation is not automatically assessed. Optional recordings stay in your browser session, are not uploaded, and disappear when the page closes.</p><div class="actions"><button type="button" id="recordStart">Start recording</button><button type="button" id="recordStop" disabled>Stop recording</button>'+listen(d.sentences[44].de,'Hear model sentence')+'</div><p id="recordState" class="fine" role="status">Microphone access is optional; you can practise without recording.</p><div id="recordPreview"></div><label class="field domain-self">How did your speaking practice go?<select id="speakingRating"><option value="">Select your own assessment</option><option value="retry">I need more practice</option><option value="developing">I spoke with some pauses</option><option value="confident">I spoke with confidence</option></select></label><button type="button" class="primary" id="saveSpeaking">Save speaking practice</button><p id="speakingState" class="v10-save-status" role="status"></p></section>'}
function renderDetail(d,all){
 host.innerHTML='<p class="crumb"><a href="'+url(d.level)+'">← All '+h(d.level)+' domains</a></p>'+sectionHead('DOMAIN ACADEMY · '+d.level,d.title,d.description)+levelBar(d.level)+progressPanel(d)+headings(d)+vocabSection(d)+sentenceSection(d)+readingSection(d)+listeningSection(d)+writingSection(d)+speakingSection(d)+'<div class="paper atlas-feature-links"><h2>Make this knowledge stick</h2><p>Review vocabulary using spaced repetition or test your understanding with sentence-level dictation.</p><div class="actions"><a class="button primary" href="/German-Pocket-Teacher/review/?level='+d.level+'">Review '+d.level+' cards →</a><a class="button" href="/German-Pocket-Teacher/dictation/?level='+d.level+'&domain='+encodeURIComponent(d.id)+'">Try dictation ↗</a><a class="button" href="/German-Pocket-Teacher/mission/?level='+d.level+'&domain='+encodeURIComponent(d.id)+'">Start guided mission ↗</a></div></div><div class="paper domain-note"><strong>About this material</strong><p>'+fineNote+'</p><a class="textlink" href="'+url(d.level)+'">Explore another '+h(d.level)+' domain</a></div>';
 bindVocabulary(d);bindScenes(d,all);bindQuiz(d,'reading');bindQuiz(d,'listening');bindDraft(d);bindSpeaking(d);
 // The next-domain link arrives before this JS-rendered section exists in the DOM.
 // Honour its fragment after content is mounted so learners land at the sentence bank.
 if(location.hash==='#domainSentences')requestAnimationFrame(()=>{
  const target=$('#sceneCards');if(target){target.scrollIntoView({block:'start',behavior:'auto'});target.focus({preventScroll:true})}
 });
}
function bindVocabulary(d){$('#domainVocabulary').addEventListener('click',e=>{const b=e.target.closest('[data-vocab]');if(!b)return;const target=$('#meaning-'+b.dataset.vocab);target.hidden=!target.hidden;b.setAttribute('aria-expanded',String(!target.hidden));b.textContent=target.hidden?'Show meaning':'Hide meaning'})}
function bindScenes(d,all){
 const root=$('#sceneCards'),mark=$('#scenePractised'),prev=$('#scenePrev'),next=$('#sceneNext');
 const bottomPrev=$('#sceneBackBottom'),continueBtn=$('#sceneContinue'),sceneJump=$('#sceneJump');
 const nextSkill=$('#sceneNextSkill'),nextChapter=$('#sceneNextChapter');
 const nextDomain=all.find((item,index)=>item.level===d.level&&index>all.indexOf(d));
 const validScenes=()=>{const stored=get(key(d,'scenes'),[]);return Array.isArray(stored)?[...new Set(stored.filter(n=>Number.isInteger(n)&&n>=0&&n<scenesPerDomain))].sort((a,b)=>a-b):[]};
 const last=get(key(d,'last-scene'),null),completed=validScenes();
 let scene=Number.isInteger(last)&&last>=0&&last<scenesPerDomain?last:(Array.from({length:scenesPerDomain},(_,i)=>i).find(i=>!completed.includes(i))??scenesPerDomain-1);
 function scrollToCurrent(){
  // Keep the learner at the new sentences, not the page header or vocabulary above them.
  root.scrollIntoView({block:'start',behavior:'auto'});
  const first=root.querySelector('.domain-sentence');if(first){first.setAttribute('tabindex','-1');first.focus({preventScroll:true})}
 }
 function draw(){
  const chunk=d.sentences.slice(scene*sentencesPerScene,scene*sentencesPerScene+sentencesPerScene),saved=get(key(d,'bookmarks'),[]),seen=validScenes(),practised=seen.includes(scene);
  $('#sceneLabel').textContent='Chapter '+(scene+1)+' of '+scenesPerDomain+' · Sentences '+(scene*sentencesPerScene+1)+'–'+(scene*sentencesPerScene+sentencesPerScene); sceneJump.value=String(scene); const chosen=d.sentences[scene*sentencesPerScene+4];$('#sceneRecallPrompt').textContent='Translate: '+(chosen?.en||'');$('#sceneRecallInput').value=get(key(d,'recall-draft:'+scene),'');const recallSaved=get(key(d,'recall:'+scene),null);$('#sceneRecallFeedback').textContent=recallSaved?'Previous attempt saved; model: '+recallSaved.model:'';$('#sceneMini').open=false;
  root.innerHTML=chunk.map((s,i)=>'<article class="domain-sentence" data-sentence="'+h(s.id)+'"><div class="domain-sentence-number">'+(scene*sentencesPerScene+i+1)+'</div><div class="domain-sentence-content">'+(s.origin==='original_context'?'<small class="v14-source-label">Original scene example</small>':'<small class="v14-source-label">Structured practice variant · unreviewed</small>')+'<p lang="de">'+escapeWord(s.de)+'</p><p class="domain-translation" hidden>'+h(s.en)+'</p><div class="actions"><button type="button" data-meaning aria-expanded="false">Show English</button>'+listen(s.de,'Play German sentence')+'<button type="button" data-bookmark="'+h(s.id)+'">'+(Array.isArray(saved)&&saved.includes(s.id)?'Saved ✓':'Save sentence')+'</button></div></div></article>').join('');
  prev.disabled=scene===0;next.disabled=scene===scenesPerDomain-1;
  bottomPrev.hidden=scene===0;
  mark.textContent=practised?'✓ Chapter '+(scene+1)+' practised':'✓ I practised these 10 sentences';
  mark.classList.toggle('scene-marked',practised);
  $('#sceneCounter').textContent=seen.length+' of '+scenesPerDomain+' chapters practised';
  $('#sceneStatus').textContent=practised?'Chapter '+(scene+1)+' saved. Continue below without scrolling back up.':'When you finish this set, mark it as practised to unlock the next step below.';
  continueBtn.hidden=!practised||scene===scenesPerDomain-1;
  if(scene<scenesPerDomain-1)continueBtn.textContent='Continue → Chapter '+(scene+2)+' (sentences '+(scene*sentencesPerScene+11)+'–'+(scene*sentencesPerScene+20)+')';
  nextSkill.hidden=!practised||scene!==scenesPerDomain-1;
  nextChapter.hidden=!practised||scene!==scenesPerDomain-1;
  if(nextDomain){nextChapter.href=url(nextDomain.level,nextDomain.id)+'#domainSentences';nextChapter.textContent='Next domain: '+nextDomain.title+' →'}
  else {nextChapter.href=url(d.level);nextChapter.textContent='Browse '+d.level+' domains →'}
  $('#sceneCompletion').classList.toggle('is-complete',practised);
  if(seen.length===scenesPerDomain){
   // Preserve the established progress flag used by Insights, backup and review.
   if(!done(d,'sentences')){if(set(key(d,'done:sentences-v14'),true)){set(key(d,'done:sentences'),true);refreshProgress(d);message('All 500 practice entries recorded.')}else message('Could not save your full completion.')} 
   $('#sceneStatus').textContent='All 500 entries practised! Continue to reading or choose the next domain below.';
  }
 }
 function navigate(target){
  if(!Number.isInteger(target)||target<0||target>=scenesPerDomain)return;
  scene=target;
  if(!set(key(d,'last-scene'),scene))message('Could not save your current scene.');
  draw();scrollToCurrent();
 }
 prev.onclick=()=>navigate(scene-1);
 next.onclick=()=>navigate(scene+1);
 sceneJump.onchange=e=>navigate(Number(e.target.value));
 bottomPrev.onclick=()=>navigate(scene-1);
 continueBtn.onclick=()=>{if(validScenes().includes(scene))navigate(scene+1)};
 const recallCheck=$('#sceneRecallCheck');recallCheck.onclick=()=>{const draft=$('#sceneRecallInput').value.trim(),feedback=$('#sceneRecallFeedback'),model=d.sentences[scene*sentencesPerScene+4];if(!draft){feedback.textContent='Write a German sentence before submitting.';return}const clean=v=>String(v).normalize('NFKC').toLocaleLowerCase('de').replace(/[„“”"\'.,!?;:()–—]/g,' ').replace(/\s+/g,' ').trim();const exact=clean(draft)===clean(model.de);if(!set(key(d,'recall:'+scene),{draft,exact,model:model.de,time:Date.now()})){feedback.textContent='Could not save your answer.';return}set(key(d,'recall-draft:'+scene),draft);feedback.textContent=(exact?'Exact model match. ':'Submitted; compare your answer. ')+'Model: '+model.de+' (Another correct phrasing may be possible.)'};
 $('#sceneRecallInput').addEventListener('input',e=>{set(key(d,'recall-draft:'+scene),e.target.value)});
 root.addEventListener('click',e=>{
  const meaning=e.target.closest('[data-meaning]');if(meaning){const p=meaning.closest('.domain-sentence').querySelector('.domain-translation');p.hidden=!p.hidden;meaning.textContent=p.hidden?'Show English':'Hide English';meaning.setAttribute('aria-expanded',String(!p.hidden));return}
  const b=e.target.closest('[data-bookmark]');if(b){const id=b.dataset.bookmark;let arr=get(key(d,'bookmarks'),[]);if(!Array.isArray(arr))arr=[];arr=arr.includes(id)?arr.filter(x=>x!==id):[...arr,id];if(set(key(d,'bookmarks'),arr))b.textContent=arr.includes(id)?'Saved ✓':'Save sentence'}
 });
 mark.onclick=()=>{
  const seen=validScenes();if(!seen.includes(scene))seen.push(scene);
  if(set(key(d,'scenes'),seen)){draw();continueBtn.hidden?nextSkill.hidden?mark.focus():nextSkill.focus():continueBtn.focus()}
  else message('Could not save this practice scene.');
 };
 draw();
}
function bindQuiz(d,scope){const questions=d[scope].questions,root=$('#quiz-'+scope),storage=key(d,'quiz:'+scope),panel=$('#'+scope+'State');let responses=get(storage,{});if(!responses||typeof responses!=='object')responses={};const pending={};
 const update=()=>{const count=Object.keys(responses).filter(k=>Number.isInteger(Number(k))&&questions[Number(k)]?.options.includes(responses[k])).length;
  panel.textContent=done(d,scope)?'Completed and saved on this device.':count+' of '+questions.length+' answers checked.';
  if(count===questions.length&&!done(d,scope)){markDone(d,scope,scope==='reading'?'Reading':'Listening');panel.textContent=scope==='reading'?'Reading completed and saved.':'Listening comprehension completed and saved.'}
 };
 const apply=(fieldset,i,value)=>{const q=questions[i];fieldset.querySelectorAll('[data-choice]').forEach(b=>{const s=q.options[Number(b.dataset.choice)];b.disabled=true;b.setAttribute('aria-pressed',String(s===value));b.classList.toggle('right',s===q.answer);b.classList.toggle('wrong',s===value&&value!==q.answer)});fieldset.querySelector('[data-check]').disabled=true;fieldset.querySelector('[data-check]').textContent='Answer checked';fieldset.querySelector('.feedback').textContent=(value===q.answer?'Correct. ':'Not quite. Correct answer: '+q.answer+'. ')+(scope==='listening'?'Recorded sentence: '+q.de+'. ':'')+(q.explanation||'')};
 root.querySelectorAll('[data-qi]').forEach(box=>{const i=Number(box.dataset.qi);if(questions[i].options.includes(responses[i]))apply(box,i,responses[i])});
 root.addEventListener('click',e=>{const choice=e.target.closest('[data-choice]');if(choice&&!choice.disabled){const box=choice.closest('[data-qi]'),i=Number(box.dataset.qi),j=Number(choice.dataset.choice);pending[i]=j;box.querySelectorAll('[data-choice]').forEach(b=>{const sel=b===choice;b.setAttribute('aria-pressed',String(sel));b.classList.toggle('selected-answer',sel)});box.querySelector('[data-check]').disabled=false;box.querySelector('.feedback').textContent='Answer selected. Press Check answer to submit.';return}
  const check=e.target.closest('[data-check]');if(check&&!check.disabled){const box=check.closest('[data-qi]'),i=Number(box.dataset.qi),j=pending[i];if(!Number.isInteger(j))return;const answer=questions[i].options[j];const next={...responses,[i]:answer};if(!set(storage,next)){box.querySelector('.feedback').textContent='Browser storage could not save this answer.';return}responses=next;apply(box,i,answer);update()}
 });update();
}
function bindDraft(d){const t=$('#domainDraft'),status=$('#domainDraftState'),count=$('#domainWords'),save=$('#domainSaveDraft'),draftKey=key(d,'draft');t.value=get(draftKey,'');
 const words=()=>t.value.trim()?t.value.trim().split(/\s+/u).length:0;
 const sync=()=>{count.textContent=words()+' words';};sync();status.textContent=done(d,'writing')?'Writing previously saved as practised.':'Draft stays in this browser until you export progress.';
 t.addEventListener('input',()=>{sync();if(set(draftKey,t.value))status.textContent='Draft autosaved in this browser; press Save to complete writing practice.'});
 save.onclick=()=>{if(words()<10){status.textContent='Write at least 10 German words before submitting. You currently have '+words()+'.';t.focus();return}if(!set(draftKey,t.value)){status.textContent='Draft could not be saved. Check browser storage.';return}markDone(d,'writing','Writing draft');status.textContent='Writing response saved. Review it against the checklist; no automated grammar score is provided.'};
}
function bindSpeaking(d){const start=$('#recordStart'),stop=$('#recordStop'),status=$('#recordState'),preview=$('#recordPreview'),save=$('#saveSpeaking'),rating=$('#speakingRating'),doneMsg=$('#speakingState');let recorder=null,stream=null,chunks=[],objectURL=null;
 doneMsg.textContent=done(d,'speaking')?'Speaking practice saved on this device.':'';
 start.onclick=async()=>{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='Microphone recording is not supported in this browser. You can still practise aloud and self-assess.';return}
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};recorder.onstop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;if(objectURL)URL.revokeObjectURL(objectURL);if(chunks.length){objectURL=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType||'audio/webm'}));preview.innerHTML='<audio controls aria-label="Play your private recording"></audio>';preview.querySelector('audio').src=objectURL;status.textContent='Recording ready for playback. It has not been uploaded.'}else status.textContent='No audio was captured.'};recorder.start();start.disabled=true;stop.disabled=false;status.textContent='Recording… press Stop when finished.'}
  catch(err){stream?.getTracks().forEach(t=>t.stop());stream=null;status.textContent='Microphone access unavailable or declined. Speaking self-review still works.'}
 };
 stop.onclick=()=>{if(recorder?.state==='recording'){recorder.stop();stop.disabled=true;start.disabled=false}};
 save.onclick=()=>{if(!rating.value){doneMsg.textContent='Please select a self-assessment after speaking aloud.';rating.focus();return}if(set(key(d,'self-rating'),rating.value)&&markDone(d,'speaking','Speaking practice'))doneMsg.textContent='Speaking self-assessment saved. The website does not automatically score pronunciation.';else doneMsg.textContent='Could not save speaking self-assessment.'};
 window.addEventListener('pagehide',()=>{if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());if(objectURL)URL.revokeObjectURL(objectURL)},{once:true});
}
export async function domains(){const items=(await data('domains-v14')).domains;const selected=params.get('domain');const d=selected?items.find(x=>x.id===selected):null;const l=d?d.level:level(params.get('level')||activeLevel());if(selected&&!d){host.innerHTML=sectionHead('Domain unavailable','Choose an existing domain','The selected domain ID is not in this version.')+'<a class="button" href="'+url(l)+'">Browse domains</a>';return}if(d)renderDetail(d,items);else directory(items,l)}
