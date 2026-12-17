import {visit,check,learningPlan} from './recall.js?v=academy31';
import {earTraining} from './ear-training.js';
import {remember,meter} from './journey.js';
import {hasStudyClip,playStudyClip} from './study-audio.js';
import {stopGerman} from './voice-v182.js';
import {$,h,icon,levelNames,levelGoals,levels,level,activeLevel,finished,get,set,logEvent,eventsToday,pill,data,path,params,sectionHead,levelTabs,lessonURL,courseURL,listen,speakPair,bindQuestions,message,empty,nfmt} from './core.js';
const dest=$('#app');
function lessonPair(row){
 const phrase=String(row.en||'');
 if(!hasStudyClip(phrase,'en'))return speakPair(row);
 const controls=`<div class="actions gpt-sentence-pace" role="group" aria-label="English translation playback"><button type="button" data-course-english="${h(phrase)}" data-course-speed="normal" aria-label="English · Normal: ${h(phrase)}">English · Normal</button><button type="button" data-course-english="${h(phrase)}" data-course-speed="slow" aria-label="English · Slow: ${h(phrase)}">English · Slow</button><span class="fine" role="status"></span></div>`;
 return speakPair(row)+controls;
}
function bindLessonEnglish(){
 for(const b of dest.querySelectorAll('[data-course-english]')){
  b.onclick=()=>{
   stopGerman();
   const status=b.parentElement.querySelector('[role="status"]');
   const ok=playStudyClip(b.dataset.courseEnglish,'en',{slow:b.dataset.courseSpeed==='slow',onStatus:message=>{status.textContent=message}});
   if(!ok)status.textContent='The English recording is unavailable. Read the translation above.';
  };
 }
}
export async function lessons(){
 const {units}=await data('lessons.v2');
 // Resolve old and current links consistently, including case differences,
 // URL-encoded lesson IDs and explicit ?id= / ?lesson= links.
 let rawId=path[1]||params.get('id')||params.get('lesson')||'';
 try{rawId=decodeURIComponent(rawId)}catch{/* Keep the original string for a helpful fallback. */}
 const normalizedId=String(rawId).trim().toUpperCase();
 const u=units.find(x=>String(x.id).toUpperCase()===normalizedId);
 if(!u){
  const starter=units.filter(x=>x.level===activeLevel()).slice(0,5);
  const choices=starter.map(x=>'<a class="lesson-row" href="'+lessonURL(x.id)+'"><span class="num">'+h(x.id)+'</span><span><b>'+h(x.title)+'</b></span></a>').join('');
  dest.innerHTML=sectionHead('Curriculum','Choose a lesson','The requested lesson link did not match an available lesson. Open a course or choose one of the lessons below.')+'<div class="actions"><a class="button" href="/German-Pocket-Teacher/courses/">Browse all courses</a></div>'+(choices?'<div class="course-list">'+choices+'</div>':'');
  console.warn('Lesson route did not resolve:',location.pathname,normalizedId);
  return;
 }

 remember(u.id);visit(u.id);const us=units.filter(x=>x.level===u.level),i=us.indexOf(u);set('last:'+u.level,u.id);set('level',u.level);
 const answersKey='lesson-answers:'+u.id,answers=get(answersKey,{})||{};
 const passage=u.reading.map(x=>x.de).join(' '), hasPassage=hasStudyClip(passage);
 const frame=document.createElement('template');frame.innerHTML='<div class="learncol reading-content">'+sectionHead('Lesson '+(i+1)+' of '+us.length+' · '+u.minutes+' minutes',u.title,u.goal)+'<span class="fine">Before you begin · '+h(u.prerequisite)+'</span><section class="paper"><h2>Understand it</h2><p>'+h(u.intro)+'</p><p>'+h(u.explanation)+'</p>'+lessonPair(u.example)+(u.extra?lessonPair(u.extra):'')+'<aside class="callout"><b>Watch for this</b><br>'+h(u.mistake)+'</aside></section><section class="paper"><h2>Words to keep</h2>'+u.vocabulary.map(lessonPair).join('')+'<a class="textlink" href="/German-Pocket-Teacher/library/?level='+u.level+'">Explore the '+u.level+' word bank</a></section><section class="paper"><h2>'+(hasPassage?'Listen, then speak':'Reading passage')+'</h2>'+(hasPassage?'<p>'+h(u.listening)+'</p><div class="actions gpt-sentence-pace" role="group" aria-label="Passage playback speed">'+listen(passage,'Normal','normal')+listen(passage,'Slow','slow')+'<p class="fine" role="status" data-study-playback-status></p></div>':'<p class="fine" data-lesson-transcript-fallback>Audio is not available here yet. Read the German passage and its English translation below.</p>')+'<details'+(hasPassage?'':' open')+'><summary>Read the passage and translation</summary>'+u.reading.map(lessonPair).join('')+'</details><h3 class="sectiongap">Say it aloud</h3><p>'+h(u.speaking)+'</p></section><section class="paper"><h2>Try writing</h2><label class="field">'+h(u.writing)+'<textarea id="draft" maxlength="6000" placeholder="Write in German…"></textarea></label><div class="actions sectiongap"><button id="saveDraft" type="button">Save writing draft</button><span class="fine" id="draftStatus" role="status">Draft is stored only in this browser.</span></div></section><section class="paper"><h2>Lesson check</h2><p class="fine">Choose an answer for every question and press Check answer. Then finish the lesson to save your progress.</p><div id="checks"></div><p class="callout">'+h(u.revision)+'</p><div class="actions"><button class="primary" id="complete"></button><button id="retry">Retry questions</button></div><p id="lessonStatus" class="fine" role="status"></p></section><div class="navrow">'+(i?'<a href="'+lessonURL(us[i-1].id)+'">Previous lesson</a>':'')+'<a href="'+courseURL(u.level)+'">Course overview</a>'+(i+1<us.length?'<a href="'+lessonURL(us[i+1].id)+'">Next lesson</a>':'<a href="/German-Pocket-Teacher/exams/?level='+u.level+'">Level assessment</a>')+'</div></div>';
 const painted=dest.querySelector('.learncol>.lesson-head');
 const col=frame.content.firstElementChild;
 if(painted?.querySelector('img')?.getAttribute('src')?.endsWith('lesson-'+u.id+'.webp')&&painted.textContent===col.firstElementChild.textContent){
  col.firstElementChild.remove();
  while(painted.nextSibling)painted.nextSibling.remove();
  painted.after(...col.childNodes);
  dest.querySelector('noscript')?.remove();
 }else{
 dest.replaceChildren(col)
 const head=dest.querySelector('.pagehead')
 head.classList.add('lesson-head')
 const copy=document.createElement('div')
 while(head.firstChild)copy.append(head.firstChild)
 head.append(copy)
 head.insertAdjacentHTML('beforeend',`<img src="/German-Pocket-Teacher/assets/illustrations/lesson-${u.id}.webp" width="360" height="245" fetchpriority="high" alt="">`)
 }
 const head=dest.querySelector('.pagehead')
 const sections=[...dest.querySelectorAll('.learncol>section')]
 const titles=['Learn','Vocabulary','Listen & speak','Write','Check']
 const menu=document.createElement('nav');menu.className='lesson-menu';menu.setAttribute('aria-label','Lesson sections')
 sections.forEach((s,j)=>{
  s.id=['lessonStart','words','read','write','lessonCheck'][j]
  menu.insertAdjacentHTML('beforeend',`<a href="#${s.id}"><span>${j+1}</span>${titles[j]}</a>`)
 })
 head.after(menu)
 const cards=document.createElement("a")
 cards.className="button lesson-cards"
 cards.href="/German-Pocket-Teacher/practice/?lesson="+u.id
 cards.innerHTML=icon("cards",18)+" Practise these "+u.vocabulary.length+" cards"
 sections[1].querySelector("h2").after(cards)
 menu.insertAdjacentHTML("afterend",learningPlan(u))
 earTraining(sections[2],u.id,u.reading);
 const ear=sections[2].querySelector('.ear');
 if(ear)sections[2].querySelector('details:not(.ear)').before(ear);

 const note=sections[0].querySelector('aside')
 note.outerHTML=`<details class="callout"><summary>Watch for this</summary>${h(u.mistake)}</details>`
 sections[4].querySelector('h2').insertAdjacentHTML('afterend',meter(0,u.questions.length,'Questions checked'))
 bindLessonEnglish();
 $('#draft').value=get('draft:'+u.id,'');
 $('#draft').oninput=e=>{$('#draftStatus').textContent=set('draft:'+u.id,e.target.value)?'Draft autosaved in this browser.':'Could not save. Copy your draft before leaving.'};
 $('#saveDraft').onclick=()=>{$('#draftStatus').textContent=set('draft:'+u.id,$('#draft').value)?'Writing draft saved on this device.':'Could not save draft. Check browser storage.'};
 const button=$('#complete'),status=$('#lessonStatus');
 function update(){
  const done=finished(u.id),count=u.questions.filter((q,i)=>Number.isInteger(answers[i])).length,attempted=count===u.questions.length;
  sections[4].querySelector('progress').value=count;button.textContent=done?'Completed · reopen lesson':'Save & finish lesson';button.disabled=false;
  status.textContent=done?'Lesson recorded as completed on this device.':attempted?'All '+count+' answers checked. Press Save & finish lesson to complete.':count+' of '+u.questions.length+' answers checked. Choose and check the remaining '+(u.questions.length-count)+' answer(s) before finishing.';
 }
 function attachChecks(){bindQuestions($('#checks'),u.questions,answers,(idx,choice)=>{check(u.id,idx,choice===u.questions[idx].correct);set(answersKey,answers);update()})}attachChecks();
 button.onclick=()=>{
  if(!finished(u.id)&&!u.questions.every((q,i)=>Number.isInteger(answers[i]))){
   status.textContent='Lesson not yet submitted: check each remaining answer before finishing.';
   const first=u.questions.findIndex((q,i)=>!Number.isInteger(answers[i]));
   const box=$('#checks').children[first];box?.scrollIntoView({block:'center',behavior:'auto'});
   box?.querySelector('button:not([disabled])')?.focus();return
  }
  const next=!finished(u.id);if(!set('lesson:'+u.id,next)){status.textContent='Could not save progress: check browser storage.';return}
  if(next){logEvent('lesson:'+u.id);if(us.every(v=>finished(v.id)))message('All lessons in '+u.level+' are complete. Your level assessment is ready.')}update()
 };
 $('#retry').onclick=()=>{for(const k of Object.keys(answers))delete answers[k];set(answersKey,answers);attachChecks();update()};update()
}
