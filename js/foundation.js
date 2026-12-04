import {nativeWords} from './native-word-index.js';
import {letterSpeech,voicePanelHTML,mountVoiceChoice,stopGerman} from './voice-v182.js';
/* V16.1 · Start from Zero, an independent, real Pre-A1 learner pathway.
 * The course is curated foundational practice, not counted in the audited dictionary.
 * All interactions are same-origin and progress stays in localStorage, with existing backup coverage.
 */
import {$,$$,h,get,set,data,bindQuestions,linkGermanWords,speech,icon,listenEnglish} from './core.js';
import {mountRecorder} from './recorder-v15.js';
const app=$('#app');
const query=new URLSearchParams(location.search);
const $id=id=>document.getElementById(id);
const E=s=>h(s);
let curriculum,disposeRecorder=()=>{};
const prefix='/German-Pocket-Teacher/pre-a1/';
const deviceOnly=['start-01','start-02'].includes(query.get('unit'))||query.get('lab')==='alphabet';
const alphabetVideo='HjMx1maLdLg';
const alphabetWatch='https://www.youtube.com/watch?v='+alphabetVideo;
function alphabetPlayer(){return `<aside class="fz-paper fz-letter-help" aria-label="Alphabet pronunciation"><h3>Hear the German alphabet</h3><p>Watch the Goethe-Institut lesson here. It plays through YouTube, not through a Windows voice. Normal and Slow on the cards below play the example words, not the letter names.</p><div class="fz-actions"><button type="button" class="fz-play" id="fzAlphabetLoad" aria-controls="fzAlphabetVideo">Load Goethe alphabet video</button><a href="${alphabetWatch}" target="_blank" rel="noopener">Open on YouTube</a></div><p class="fz-hint" id="fzAlphabetPrivacy">The YouTube player loads only when you ask. Internet connection required.</p><div id="fzAlphabetVideo"></div><p id="fzLetterStatus" role="status" aria-live="polite"></p></aside>`}
function openAlphabetPlayer(){
 const wrap=$id('fzAlphabetVideo'), button=$id('fzAlphabetLoad');
 if(!wrap||wrap.firstElementChild)return;
 stopRecording();stopGerman();
 const player=document.createElement('iframe');
 player.title='Goethe-Institut: The German alphabet'; player.width='640';player.height='360';
 player.style.cssText='display:block;width:100%;max-width:640px;height:auto;min-height:200px;aspect-ratio:16/9;border:0;margin-top:1rem';
 player.allowFullscreen=true;player.allow='encrypted-media; picture-in-picture';
 player.referrerPolicy='strict-origin-when-cross-origin';
 player.src='https://www.youtube-nocookie.com/embed/'+alphabetVideo;
 wrap.append(player);button.hidden=true;player.focus();
 $id('fzAlphabetPrivacy').textContent='Press Play in the video. If the player is blocked, use Open on YouTube.';
}

function href(unit){return prefix+'?unit='+encodeURIComponent(unit.id)}
function playButton(text,label='Listen',pace='',spokenLabel=text){return `<button type="button" class="fz-play" data-fz-voice="${E(text)}" data-fz-pace="${E(pace)}" aria-label="${E(label)}: ${E(spokenLabel)}">${icon('volume',16)} ${E(label)}</button>`}
function playbackPair(text,label='German sentence'){return `<div class="fz-actions fz-playback" role="group" aria-label="${E(label)} playback speed">${playButton(text,'Normal','normal')}${playButton(text,'Slow','slow')}<p class="fz-hint" role="status" data-study-playback-status></p></div>`}
let recordedAudio, recordedStatus;
function stopRecording(message='Playback stopped.'){
 if(recordedAudio){recordedAudio.pause();recordedAudio=null;if(recordedStatus)recordedStatus.textContent=message;recordedStatus=null}
}
const nativeAudioURL=clip=>clip.external||new URL('../assets/native-examples/'+clip.file,import.meta.url).href;
function recordedButtons(word){
 const clip=nativeWords[word];
 if(!clip)return '';
 return `<div class="fz-actions fz-recorded" role="group" aria-label="Recorded pronunciation: ${E(word)}"><button type="button" class="fz-play" data-fz-recording="${E(word)}" data-rate="1" aria-label="Hear recording at normal speed: ${E(word)}">${icon('volume',16)} Normal</button><button type="button" class="fz-play" data-fz-recording="${E(word)}" data-rate=".82" aria-label="Hear recording slowly: ${E(word)}">Slow</button><p class="fz-hint" role="status" data-recording-status></p><a hidden class="fz-hint" data-recording-file href="${E(nativeAudioURL(clip))}" target="_blank" rel="noopener">Open recording file</a>${clip.external?`<a class="fz-hint" href="${E(clip.source)}" target="_blank" rel="noopener noreferrer">Open recording source</a>`:""}</div>`;
}
function recordPlayback(button){
 const config=nativeWords[button.dataset.fzRecording];if(!config)return;
 stopGerman();stopRecording();
 const out=button.closest('.fz-recorded')?.querySelector('[data-recording-status]');
 const fallback=button.closest('.fz-recorded')?.querySelector('[data-recording-file]');
 if(fallback)fallback.hidden=true;
 const player=new Audio(nativeAudioURL(config));
 recordedAudio=player;recordedStatus=out;player.playbackRate=Number(button.dataset.rate)||1;player.preservesPitch=true;
 const update=msg=>{if(recordedAudio===player&&out)out.textContent=msg};
 player.addEventListener('ended',()=>{if(recordedAudio===player)stopRecording('Playback finished.')},{once:true});
 player.play().then(()=>update('Playing a human recording.')).catch(()=>{if(recordedAudio===player){stopRecording('Audio could not play here. Try opening the recording file directly.');if(fallback)fallback.hidden=false}});
}
const recordingNote='<p class="fz-hint">Normal and Slow play human recordings in the example-word cards. Those recordings are from different speakers and do not need a device voice. <a href="/German-Pocket-Teacher/assets/native-examples/NOTICE.txt">Recording sources and licences</a>.</p>';
function naturalButton(text){return `<button type="button" class="fz-voice" data-fz-voice="${E(text)}">${icon('sound',16)} Hear German voice</button>`}
function percent(){return curriculum.units.filter(u=>get('foundation:done:'+u.id,false)===true).length}
function header(){return `<div class="fz-topline"><a href="${prefix}">← Start from Zero</a><span>PRE-A1 · BEFORE A1</span><a href="/German-Pocket-Teacher/courses/A1/">A1 course →</a></div>`}
function navTools(){return `<nav class="fz-tabs" aria-label="Foundation learning tools"><a ${!query.has('unit')&&!query.has('lab')?'aria-current="page"':''} href="${prefix}">Learning path</a><a ${query.get('lab')==='alphabet'?'aria-current="page"':''} href="${prefix}?lab=alphabet">Alphabet & sounds</a><a ${query.get('lab')==='numbers'?'aria-current="page"':''} href="${prefix}?lab=numbers">Numbers 0–100</a><a href="/German-Pocket-Teacher/courses/A1/">Continue into A1</a></nav>`}
function overview(){
 const completed=percent(), last=get('foundation:last-unit',null);
 const unfinished=u=>!get('foundation:done:'+u.id,false);
 const pinned=curriculum.units.find(u=>u.id===last&&unfinished(u));
 const resume=pinned||curriculum.units.find(unfinished)||curriculum.units.at(-1);
 app.innerHTML=`<div class="fz-shell">${header()}<section class="fz-hero"><div class="fz-hero-copy"><span class="fz-tag">Your first German learning journey</span><h1>Start from <em>zero.</em></h1><p>Never learned German? Begin with letters and sounds. Learn numbers, first words, greetings and short conversations—one small, illustrated lesson at a time.</p><div class="fz-hero-actions"><a class="fz-primary" href="${href(resume)}">${pinned?'Resume '+pinned.title:completed?'Continue learning':'Begin lesson 1'} ${icon('play',16)}</a><a class="fz-outline" href="${prefix}?lab=alphabet">Hear the alphabet</a></div><p class="fz-caption">Free · No account needed · Progress saved on this device</p></div><img src="/German-Pocket-Teacher/assets/illustrations/classroom.webp" alt="Friendly cartoon scene showing learners and a teacher in a German classroom" width="580" height="420"></section>
 <section class="fz-stats" aria-label="Pre-A1 learning path overview"><div><strong>${completed}<small> / 16</small></strong><span>Units completed</span></div><div><strong>30</strong><span>Letters and special characters</span></div><div><strong>101</strong><span>Numbers with study audio</span></div><div><strong>16</strong><span>Listening mini-stories</span></div></section>
 <div class="fz-progress"><div><b>Foundation progress</b><span>${Math.round(completed/16*100)}%</span></div><progress value="${completed}" max="16" aria-label="${completed} of 16 foundation units completed"></progress></div>
 ${navTools()}<div class="fz-section-head"><h2>16 guided units. One confident beginning.</h2><p>Choose any lesson, or work in order. The next lesson button is always at the bottom where you finish.</p></div><div class="fz-unit-grid">${curriculum.units.map((u,i)=>`<a class="fz-unit-card" href="${href(u)}"><img src="/German-Pocket-Teacher/assets/illustrations/${u.art}.webp" alt="" loading="lazy"><span class="fz-unit-n">UNIT ${String(i+1).padStart(2,'0')}</span><h3>${E(u.title)}</h3><p>${E(u.goal)}</p><span class="fz-unit-state">${get('foundation:done:'+u.id,false)?'✓ Completed':'Open lesson →'}</span></a>`).join('')}</div>
 <section class="fz-finish-banner"><div><h2>After Pre-A1: begin your A1 course.</h2><p>Learn to build longer sentences, follow graded conversations and practise all four language skills.</p></div><a class="fz-outline" href="/German-Pocket-Teacher/courses/A1/">Explore A1 →</a></section></div>`;
}
function lettersSection(letters,full=false){return `${alphabetPlayer()}<div class="fz-letters">${letters.map(x=>`<article class="fz-letter"><div class="fz-letter-heading"><strong>${E(x.letter)}</strong><span>${E(x.ipa)}</span></div><p><b lang="de">${E(x.example)}</b><small>${E(x.en)}</small></p><div class="fz-actions">${playButton(letterSpeech(x.letter),'Letter name (device voice)','',x.letter).replace('<button ','<button data-letter-name="true" ')}${nativeWords[x.example]?'':playButton(x.example,'Hear example word')}<p class="fz-hint" role="status" data-study-playback-status></p></div>${recordedButtons(x.example)}</article>`).join('')}</div>${full?'<p class="fz-hint">These are letter names and useful example words, not a complete phonetic transcription of every spelling.</p>':''}`}
function patternsSection(){return recordingNote+`<div class="fz-pattern-grid">${curriculum.sound_patterns.map(x=>`<article class="fz-pattern"><div class="fz-letter-heading"><strong>${E(x.pattern)}</strong><span>${E(x.ipa)}</span></div><p><b lang="de">${E(x.example)}</b> · ${E(x.en)}</p><p class="fz-hint">${E(x.tip)}</p>${recordedButtons(x.example)||playButton(x.example,'Hear example')}</article>`).join('')}</div>`}
function numberTrainer(){return `<section class="fz-paper fz-numbers"><h2>Number Explorer: 0–100</h2><p>Type any whole number from 0 to 100, see its German spelling, and play the pronunciation.</p><form id="fzNumberForm" class="fz-number-form"><label for="fzNumberInput">Choose a number</label><input id="fzNumberInput" type="number" value="21" min="0" max="100" step="1" required><button type="submit">Show number</button></form><div class="fz-number-result"><strong id="fzNumberValue">21</strong><p id="fzNumberWord" lang="de">einundzwanzig</p><button class="fz-play" type="button" id="fzNumberPlay">▶ Hear number</button></div><h3>Try these numbers</h3><div class="fz-number-picks">${[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,25,30,37,40,50,60,70,80,90,99,100].map(n=>`<button type="button" data-pick-number="${n}">${n}</button>`).join('')}</div><details><summary>See all 101 number spellings</summary><div class="fz-number-list">${curriculum.numbers.map(({value,de})=>`<div><b>${value}</b><span lang="de">${E(de)}</span>${playButton(de,'▶')}</div>`).join('')}</div></details></section>`}
function alphabetLab(){
 app.innerHTML=`<div class="fz-shell">${header()}${navTools()}<div class="fz-section-head"><span class="fz-tag">The complete beginner sound lab</span><h1>German letters and pronunciation</h1><p>Hear the letters in the alphabet video, then practise with the example words.</p></div><div class="fz-story"><img src="/German-Pocket-Teacher/assets/illustrations/classroom.webp" alt="Cartoon classroom with learners practising German letters"><div><h2>26 letters + Ä, Ö, Ü and ß</h2><p>The alphabet has 26 basic Latin letters. German also uses the umlauted letters and ß. Start by listening, then try writing or saying each sound.</p><a class="fz-outline" href="${href(curriculum.units[0])}">Start the first unit</a></div></div><section class="fz-paper"><h2>Alphabet practice</h2>${lettersSection(curriculum.letters,true)}</section><section class="fz-paper"><h2>Common German sound patterns</h2><p>Some combinations of letters make one characteristic sound. Practise the word, not just the isolated letters.</p>${patternsSection()}</section><div class="fz-bottom-nav"><a href="${href(curriculum.units[0])}">Start unit 1 →</a><a href="${prefix}?lab=numbers">Next: numbers 0–100 →</a></div></div>`;
}
function numbersLab(){
 app.innerHTML=`<div class="fz-shell">${header()}${navTools()}<div class="fz-section-head"><span class="fz-tag">Count with confidence</span><h1>German numbers, 0–100</h1><p>See how German numbers are built. Hear the displayed number with a compatible German female voice or generated study audio.</p></div>${numberTrainer()}<section class="fz-paper"><h2>Counting tips</h2><p><b>13–19:</b> dreizehn, vierzehn, fünfzehn. Note the shortened forms <b>sechzehn</b> and <b>siebzehn</b>.</p><p><b>21–99:</b> say the ones before the tens. For example: <strong lang="de">einundzwanzig</strong> = one-and-twenty.</p><p><b>100:</b> <strong lang="de">einhundert</strong>.</p></section><div class="fz-bottom-nav"><a href="${href(curriculum.units[3])}">Practise 0–20 in a lesson →</a><a href="${href(curriculum.units[4])}">Practise 21–100 →</a></div></div>`;
 attachNumbers();
}
function attachNumbers(){
 const form=$id('fzNumberForm');if(!form)return;
 const input=$id('fzNumberInput');let shown=Number($id('fzNumberValue').textContent);
 const show=(n)=>{if(!Number.isInteger(n)||n<0||n>100)return false;shown=n;input.value=n;$id('fzNumberValue').textContent=n;$id('fzNumberWord').textContent=curriculum.numbers[n].de;return true};
 form.onsubmit=e=>{e.preventDefault();if(!input.reportValidity())return;show(+input.value)};
 $$('.fz-number-picks [data-pick-number]',app).forEach(b=>b.onclick=()=>show(+b.dataset.pickNumber));
 $id('fzNumberPlay').onclick=()=>playFoundationVoice(curriculum.numbers[shown].de);
}
function describeUnit(u,i){
 if(!get('foundation:done:'+u.id,false))set('foundation:last-unit',u.id);
 const listened=u.listening.de;
 const examples=u.examples.map((s,j)=>`<article class="fz-sentence"><div class="fz-sentence-row"><span class="fz-line-num">${String(j+1).padStart(2,'0')}</span><strong lang="de">${linkGermanWords(s.de)}</strong></div><p>${E(s.en)}</p>${playbackPair(s.de)}</article>`).join('');
 const words=u.vocab.map(v=>{
  const bare=v.de.replace(/^(?:der|die|das) /,'');
  const clip=Object.hasOwn(nativeWords,v.de)?v.de:Object.hasOwn(nativeWords,bare)?bare:null;
  return `<div class="fz-word${clip?' fz-word-recorded':''}"><span><a lang="de" href="/German-Pocket-Teacher/library/?q=${encodeURIComponent(v.de)}" title="Look up German expression">${E(v.de)}</a><small>${E(v.en)}</small>${clip&&clip!==v.de?`<small>Recording: <b lang="de">${E(clip)}</b> (without the article)</small>`:''}</span>${clip?recordedButtons(clip):`<div class="fz-actions">${playButton(v.de,'Hear')}<p class="fz-hint" role="status" data-study-playback-status></p></div>`}</div>`;
 }).join('');
 const special=i===0?`<section class="fz-paper"><h2>Alphabet A–M</h2>${lettersSection(curriculum.letters.slice(0,13))}</section>`:
 i===1?`<section class="fz-paper"><h2>Alphabet N–Z plus special characters</h2>${lettersSection(curriculum.letters.slice(13))}</section>`:
 i===2?`<section class="fz-paper"><h2>German sound patterns</h2>${patternsSection()}</section>`:
 i===3||i===4?numberTrainer():'';
 const answers=get('foundation:answers:'+u.id,{})||{};
 const isComplete=get('foundation:done:'+u.id,false)===true;
 app.innerHTML=`<div class="fz-shell">${header()}${navTools()}<div class="fz-unit-layout"><aside class="fz-rail" aria-label="Your learning units"><b>YOUR FOUNDATION</b><p class="fz-rail-hint">Browse all 16 units; swipe sideways on smaller screens.</p><div class="fz-rail-list">${curriculum.units.map((x,n)=>`<a class="${x.id===u.id?'fz-active':''}" href="${href(x)}" ${x.id===u.id?'aria-current="page"':''}><span>${String(n+1).padStart(2,'0')}</span><span>${E(x.title)}</span>${get('foundation:done:'+x.id,false)?'✓':''}</a>`).join('')}</div><a href="${prefix}">← Full pathway</a></aside><div class="fz-unit-main"><div class="fz-unit-intro"><div><span class="fz-tag">START FROM ZERO · UNIT ${String(i+1).padStart(2,'0')} OF 16</span><h1>${E(u.title)}</h1><p>${E(u.goal)}</p><span class="fz-unit-state" id="fzUnitBadge">${isComplete?'✓ Unit completed':'Beginner friendly · ~15–25 minutes'}</span></div><img src="/German-Pocket-Teacher/assets/illustrations/${u.art}.webp" alt="Cartoon illustration supporting the ${E(u.title)} lesson" width="450" height="310"></div>
 <div class="fz-stepper"><span>Learn</span><span>Listen</span><span>Practise</span><span>Speak</span><span>Continue</span></div>
 <section class="fz-paper"><h2>1. Understand the idea</h2><p>${E(u.kicker)}</p><div class="fz-tip"><b>Teacher’s note</b><p>${E(u.tip)}</p></div></section>
 ${deviceOnly?recordingNote:''}
 ${special}
 <section class="fz-paper"><h2>2. Your first words</h2><p>Tap a German word to look up its meaning. Normal and Slow play a human recording where available. “Hear” uses the pronunciation options available for this lesson.</p><div class="fz-word-grid">${words}</div></section>
 <section class="fz-paper"><h2>3. Short example sentences</h2><p>Read the German, listen, and use the English to check meaning. Each sentence can be opened in the dictionary word by word.</p><div class="fz-example-list">${examples}</div></section>
 <section class="fz-paper" id="fzListen"><h2>4. Listen first</h2><p>Listen without reading. Replay at a slower speed if you need more time, then reveal the transcript.</p><div class="fz-audio-panel">${playbackPair(listened,'German passage')}<p class="fz-hint">${deviceOnly?'This lesson does not use generated German audio. The alphabet video above covers the letter names; it is not a recording of this passage.':'This passage uses a compatible German voice or the academy’s generated study audio.'}</p></div><details><summary>Show German transcript and English meaning</summary><div class="fz-actions">${listenEnglish(u.listening.en,'Hear English meaning')}</div><p lang="de" class="fz-dialogue">${E(listened)}</p><p>${E(u.listening.en)}</p></details></section>
 <section class="fz-paper" id="fzChecks"><h2>5. Check your understanding</h2><p>Choose each answer and press <b>Check answer</b>. Answers are saved even when you make a mistake.</p><div id="fzQuestions"></div></section>
 <section class="fz-paper"><h2>6. Write your first German</h2><p>${E(u.writing.prompt)}</p><textarea id="fzDraft" maxlength="4000" rows="4" aria-label="My German writing draft" placeholder="Write a few German words or sentences here…"></textarea><div class="fz-actions"><button type="button" id="fzSaveDraft">Save draft</button><span id="fzDraftStatus" class="fz-hint" role="status">Saved privately in this browser.</span></div><details><summary>See a German model response</summary><p lang="de" class="fz-dialogue">${E(u.writing.model)}</p>${playButton(u.writing.model,'Hear model')}</details><div class="fz-typing"><h3>Mini spelling check</h3><p>Write this German expression: <b>${E(u.typing.meaning)}</b>.</p><form id="fzTypingForm"><input id="fzTypeInput" maxlength="220" required autocomplete="off" spellcheck="false" aria-label="German spelling answer" placeholder="Type in German…"><button type="submit">Check spelling</button></form><p id="fzTypeFeedback" role="status" aria-live="polite"></p></div></section>
 <section class="fz-paper"><h2>7. Say it aloud</h2><p>${E(u.speaking.prompt)}</p><div class="fz-dialogue" lang="de">${E(u.speaking.model)}</div><div class="fz-actions">${playButton(u.speaking.model,'Hear useful phrases')}<button id="fzSpoken" class="fz-voice" type="button" aria-pressed="${get('foundation:spoken:'+u.id,false)?'true':'false'}">${get('foundation:spoken:'+u.id,false)?'✓ Speaking practised':'Mark speaking practised'}</button></div><div id="fzRecorder"></div></section>
 <section class="fz-paper fz-completion" id="fzFinish"><h2>8. Complete this unit</h2><p id="fzCompletionMessage" role="status"></p><button type="button" id="fzComplete" class="fz-primary">${isComplete?'✓ Unit completed':'Finish this unit'}</button><div class="fz-bottom-nav"><a href="${i?href(curriculum.units[i-1]):prefix}">← ${i?'Previous unit':'Course overview'}</a>${i+1<curriculum.units.length?`<a class="fz-primary" id="fzNext" href="${href(curriculum.units[i+1])}">Continue → Unit ${i+2} ${icon('play',16)}</a>`:`<a class="fz-primary" href="/German-Pocket-Teacher/courses/A1/">Continue → Start A1 ${icon('play',16)}</a>`}</div><p class="fz-hint">Your progress stays on this device. To transfer it, use <a href="/German-Pocket-Teacher/resources/">Download progress</a>.</p></section>
 </div></div></div>`;
 const qs=$id('fzQuestions');bindQuestions(qs,u.questions,answers,()=>{set('foundation:answers:'+u.id,answers);status()});
 const textarea=$id('fzDraft');textarea.value=get('foundation:draft:'+u.id,'');textarea.oninput=()=>{set('foundation:draft:'+u.id,textarea.value);$id('fzDraftStatus').textContent='Draft autosaved on this device.'};
 $id('fzSaveDraft').onclick=()=>{$id('fzDraftStatus').textContent=set('foundation:draft:'+u.id,textarea.value)?'Draft saved on this device.':'Storage unavailable.'};
 const typeInput=$id('fzTypeInput'),typeFeedback=$id('fzTypeFeedback');typeInput.value=get('foundation:typed:'+u.id,'');
 const normalize=s=>String(s).normalize('NFKC').toLocaleLowerCase('de').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[.!?,;:]/g,'').replace(/\s+/g,' ').trim();
 $id('fzTypingForm').onsubmit=e=>{e.preventDefault();if(!typeInput.reportValidity())return;const answer=typeInput.value.trim();set('foundation:typed:'+u.id,answer);const pass=normalize(answer)===normalize(u.typing.expected);typeFeedback.innerHTML=(pass?'<b>Correct!</b> ':'<b>Compare with the model:</b> ')+`<span lang="de">${E(u.typing.expected)}</span>`+(pass?'':' Try again.');status()};
 const spoken=$id('fzSpoken');spoken.onclick=()=>{const yes=get('foundation:spoken:'+u.id,false)!==true;set('foundation:spoken:'+u.id,yes);spoken.setAttribute('aria-pressed',String(yes));spoken.textContent=yes?'✓ Speaking practised':'Mark speaking practised';status()};
 disposeRecorder=mountRecorder($id('fzRecorder'),'foundation-'+u.id);
 function status(){const n=u.questions.filter((q,j)=>Number.isInteger(answers[j])).length;const typed=!!get('foundation:typed:'+u.id,'');const done=get('foundation:done:'+u.id,false)===true;
  $id('fzCompletionMessage').textContent=done?'You completed this unit. Continue below, or practise it again any time.':`Checkpoint: ${n}/3 comprehension answers checked. ${typed?'Spelling attempted.':'Try the mini spelling check.'} You can practise speaking with or without recording.`;
  $id('fzComplete').disabled=done; $id('fzComplete').textContent=done?'✓ Completed':'Finish this unit';}
 $id('fzComplete').onclick=()=>{if(!u.questions.every((q,j)=>Number.isInteger(answers[j]))){$id('fzCompletionMessage').textContent='Please check all three understanding questions before finishing.';const first=Array.from(qs.children).find((x,j)=>!Number.isInteger(answers[j]));first?.scrollIntoView({behavior:'smooth',block:'center'});first?.querySelector('[data-q]')?.focus();return}
 if(!get('foundation:typed:'+u.id,'')){$id('fzCompletionMessage').textContent='Complete the mini spelling check first. You can learn from mistakes.';$id('fzTypeInput').focus();$id('fzTypeInput').scrollIntoView({behavior:'smooth',block:'center'});return}
 if(set('foundation:done:'+u.id,true)){if(get('foundation:last-unit',null)===u.id)set('foundation:last-unit',curriculum.units[i+1]?.id??null);status();$id('fzUnitBadge').textContent='✓ Unit completed';$id('fzNext')?.focus();}else $id('fzCompletionMessage').textContent='Progress could not be saved. Check browser storage.';
 };status();if(i===3||i===4)attachNumbers();
}
function playFoundationVoice(text,rate=1){speech(text,{slow:rate<1})}
function listenDelegates(){app.addEventListener('click',e=>{const r=e.target.closest('[data-fz-recording]');if(r&&app.contains(r)){recordPlayback(r);return}const b=e.target.closest('[data-fz-voice]');if(b&&app.contains(b)){stopRecording();const pace=b.dataset.fzPace;speech(b.dataset.fzVoice,{slow:pace?pace==='slow':undefined,allowGenerated:!deviceOnly,output:b.hasAttribute('data-letter-name')?$id('fzLetterStatus'):b.closest('.fz-actions')?.querySelector('[data-study-playback-status]')})}})}
export async function foundation(){
 try{curriculum=await data('foundation-v16');document.body.classList.add('premium-ui-v16','foundation-v16');
 const current=query.get('unit');const lab=query.get('lab');
 if(current){const i=curriculum.units.findIndex(u=>u.id===current);if(i>=0)describeUnit(curriculum.units[i],i);else{app.innerHTML=`<div class="fz-shell">${header()}<div class="fz-paper"><h1>Unit not found</h1><p>Choose one of the 16 beginner units.</p><a class="fz-primary" href="/German-Pocket-Teacher/pre-a1/">Browse Start from Zero →</a></div></div>`;}}
 else if(lab==='alphabet')alphabetLab();else if(lab==='numbers')numbersLab();else overview();
 const panel=document.createElement('details');panel.className='fz-device-settings';
 const summary=document.createElement('summary');summary.textContent='Device voice settings (not needed for recordings)';
 panel.append(summary);const device=document.createElement('div');device.innerHTML=voicePanelHTML();panel.append(device);
 app.append(panel);
 $id('fzAlphabetLoad')?.addEventListener('click',openAlphabetPlayer);
 const letterStatus=$id('fzLetterStatus');
 if(letterStatus)new MutationObserver(()=>{
  if(!/voice is not available|voice could not|voice settings/i.test(letterStatus.textContent))return;
  const shortcut=document.createElement('a');shortcut.href='#fzAlphabetVideo';shortcut.textContent='Use the alphabet video instead';
  shortcut.onclick=e=>{e.preventDefault();openAlphabetPlayer();$id('fzAlphabetVideo').querySelector('iframe')?.scrollIntoView({block:'center'})};
  letterStatus.replaceChildren('Individual letter playback is unavailable in this browser. ',shortcut,'.');
 }).observe(letterStatus,{childList:true,subtree:true});
 const dispose=mountVoiceChoice(device.firstElementChild);listenDelegates();document.querySelector('.v20-voice-stop')?.addEventListener('click',()=>stopRecording());window.addEventListener('pagehide',()=>{stopRecording();stopGerman();dispose();disposeRecorder()},{once:true});
 }catch(err){console.error('Pre-A1 could not load:',err);app.innerHTML=`<div class="fz-shell"><section class="fz-paper"><h1>Start from Zero is temporarily unavailable</h1><p>One of the packaged learning files could not load. Try refreshing; if it persists, reinstall the complete website archive.</p><button onclick="location.reload()">Try again</button><a class="fz-outline" href="/German-Pocket-Teacher/courses/A1/">Open A1</a></section></div>`;}
}
