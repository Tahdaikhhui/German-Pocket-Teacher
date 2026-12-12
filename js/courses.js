import {hasNewStudyClip,hasStudyClip,playStudyClip} from './study-audio.js';
import {stopGerman} from './voice-v182.js';
import {$,h,icon,levelNames,levelGoals,levels,level,activeLevel,finished,get,set,logEvent,eventsToday,pill,data,path,params,sectionHead,levelTabs,lessonURL,courseURL,listen,speakPair,bindQuestions,message,empty,nfmt} from './core.js';
const dest=$('#app');
const tools=[
 ['Start from Zero · Pre-A1','16 illustrated foundation units, alphabet and counting','book','/German-Pocket-Teacher/pre-a1/'],
 ['Word bank','Words, phrases and examples','cards','/German-Pocket-Teacher/library/'],
 ['Grammar lab','Rules in context with practice','pen','/German-Pocket-Teacher/grammar/'],
 ['Sound studio','Letters, sounds and stress','sound','/German-Pocket-Teacher/sounds/'],
 ['Exam practice','Four skills at every level','headphones','/German-Pocket-Teacher/exams/'],
 ['A1 & A2 certificate mock packs','100 interactive timed mocks · free practice','clock','/German-Pocket-Teacher/certification/'],
 ['Grammar Gym','8,000 bilingual practice questions','pen','/German-Pocket-Teacher/gym/'],
 ['Numbers 1–100','German counting with audio','goal','/German-Pocket-Teacher/numbers/'],
 ['Four-skills studio','Reading, listening, writing & speaking','book','/German-Pocket-Teacher/skills/'],
 ['Domain academy','36 domains · 500 entries each','layers','/German-Pocket-Teacher/domains/'],
 ['Daily plans','15, 30, 60 and 90-minute practice','clock','/German-Pocket-Teacher/daily/'],
 ['Memory lab','Scheduled retrieval practice of learning cards','layers','/German-Pocket-Teacher/review/'],
 ['Mission Control','Five checkpoints combining six skills','goal','/German-Pocket-Teacher/mission/'],
 ['Sentence Observatory','Explore and practise 18,000 entries','book','/German-Pocket-Teacher/sentences/'],
 ['Progress Observatory','Transparent personal study analytics','clock','/German-Pocket-Teacher/insights/'],
 ['Dictation studio','180 listening and writing challenges with academy audio','headphones','/German-Pocket-Teacher/dictation/']
];
export function courseCards(units){return '<div class="courses">'+levels.map(l=>{const us=units.filter(x=>x.level===l),count=us.filter(x=>finished(x.id)).length;return '<a class="course-card" href="'+courseURL(l)+'"><span class="levelnum">'+l+'</span><h3>'+levelNames[l]+'</h3><p>'+levelGoals[l]+'</p><progress aria-label="'+l+' lessons complete" value="'+count+'" max="'+us.length+'"></progress><span class="fine">'+count+' of '+us.length+' lessons complete</span></a>'}).join('')+'</div>'}
export async function home(){
 const {units,counts}=await data('catalog.v2'),l=activeLevel(),us=units.filter(u=>u.level===l);
 const u=us.find(row=>!finished(row.id)&&row.id===get('last:'+l))||us.find(row=>!finished(row.id))||us[0];
 const ev=eventsToday(),goal=Number(get('goal',3))||3,cards=ev.filter(k=>k.startsWith('card:')).length;
 const plan=[['Finish a lesson',lessonURL(u.id),ev.some(k=>k.startsWith('lesson:'))],['Review '+goal+' cards','/German-Pocket-Teacher/practice/?level='+l,cards>=goal],['Try a grammar question','/German-Pocket-Teacher/grammar/?level='+l,ev.some(k=>k.startsWith('grammar:'))]];
 const done=plan.filter(x=>x[2]).length;
 const domains=await data('domain-index-v18');
 const atlasCompleted=domains.reduce((count,d)=>count+['sentences','reading','listening','writing','speaking'].filter(k=>get('domain:'+d.id+':done:'+k,false)).length,0);
 const today=new Date();const todayKey=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 const reviews=get('atlas:daily:'+todayKey,[]);const reviewCount=Array.isArray(reviews)?reviews.length:0;
 const startZero='<section class="fz-home-entry"><div><span>NEW · PRE-A1 PATHWAY</span><h2>Completely new to German? Start from zero.</h2><p>Learn letters and their sounds, numbers 0–100, first vocabulary and your first short German conversation.</p></div><a href="/German-Pocket-Teacher/pre-a1/" class="fz-primary">Begin Pre-A1 →</a></section>';
 const pulse='<section class="atlas-pulse" aria-label="Learning overview"><article><span>LEARNING DOMAINS</span><strong>36 <small>/ A1–B2</small></strong><p>9 real-life topics per level</p></article><article><span>PRACTICE SENTENCES</span><strong>18,000</strong><p>Contextual learning placements</p></article><article><span>YOUR DOMAIN PROGRESS</span><strong>'+atlasCompleted+'<small> / 180 sections</small></strong><p>Saved on this device</p></article><article><span>REVIEWED TODAY</span><strong>'+reviewCount+'</strong><p>Spaced-repetition cards</p></article></section>'; 
 const genesisHero=`<section class="genesis-hero"><div><span class="genesis-kicker">Structured learning · Pre-A1 to B2</span><h1>German, one meaningful step at a time.</h1><p>From your first German sound to confident everyday communication. Learn in context, practise all four skills and prepare for your A1 or A2 certificate exam.</p><div class="actions"><a class="button primary" href="/German-Pocket-Teacher/pre-a1/">Start from zero →</a><a class="button" href="/German-Pocket-Teacher/courses/">Explore A1–B2</a><a class="button" href="/German-Pocket-Teacher/certification/dashboard/">Exam dashboard</a></div></div><img src="/German-Pocket-Teacher/assets/illustrations/classroom.webp" alt="Illustrated German language classroom" width="640" height="480" fetchpriority="high"></section><div class="genesis-paths"><a href="/German-Pocket-Teacher/certification/academy/?level=A1#online-mocks"><small>01 · CERTIFICATE PREPARATION</small><strong>Zero to A1</strong><small>Foundation, targeted skills and 50 online practice mocks.</small><span>Explore A1 →</span></a><a href="/German-Pocket-Teacher/certification/academy/?level=A2#online-mocks"><small>02 · CERTIFICATE PREPARATION</small><strong>A1 to A2</strong><small>Everyday German, exam strategies and 50 online practice mocks.</small><span>Explore A2 →</span></a><a href="/German-Pocket-Teacher/skills/?level=${l}"><small>03 · DAILY LEARNING</small><strong>Four skills studio</strong><small>Read, listen, write and speak in realistic situations.</small><span>Start practice →</span></a></div>`;
 dest.innerHTML='<div class="deskhead"><div><p class="eyebrow language"><span class="flagmark"></span> English to German</p><h2>Your study desk</h2></div><span class="date">'+h(new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}))+'</span></div>'+genesisHero+pulse+'<div class="home-grid"><section class="hero atlas-home-hero"><div class="atlas-orbit" aria-hidden="true"><span class="atlas-orbit-a"></span><span class="atlas-orbit-b"></span><span class="atlas-orbit-c"></span><b>DE</b></div><div class="herocopy"><p class="eyebrow">Your next lesson</p><h2>'+h(u.title)+'</h2><p class="meta"><span>'+l+' · Lesson '+(us.indexOf(u)+1)+'</span><span>·</span>'+icon('clock',15)+' '+u.minutes+' min</p><a class="button gold" href="'+lessonURL(u.id)+'">'+icon('play',15)+(get('last:'+l)===u.id?'Resume lesson':'Open lesson')+'</a></div></section><section class="daypanel panel"><div class="daytop"><h2>Daily practice</h2><span class="tile-icon tone2">'+icon('goal')+'</span></div><div><p class="fine"><b>'+done+' of 3</b> steps complete</p><progress value="'+done+'" max="3" aria-label="Daily plan"></progress></div><div class="dayplan">'+plan.map(([s,a,c])=>'<a class="dayrow" href="'+a+'"><span class="tick '+(c?'yes':'')+'">'+(c?icon('check',12):'')+'</span>'+h(s)+(c?' · Done':'')+'</a>').join('')+'</div></section></div><nav class="v10-quicklinks" aria-label="Additional learning studios"><a href="/German-Pocket-Teacher/reading/">Reading Library</a><a href="/German-Pocket-Teacher/listening/">Listening Studio</a><a href="/German-Pocket-Teacher/writing/">Writing Academy</a><a href="/German-Pocket-Teacher/speaking/">Speaking Studio</a><a href="/German-Pocket-Teacher/patterns/">Sentence Practice</a><a href="/German-Pocket-Teacher/domains/?level='+l+'">Domain Academy</a></nav><section class="atlas-accelerators"><a href="/German-Pocket-Teacher/review/?level='+l+'"><span class="atlas-bolt">↗</span><b>Recall engine</b><small>Remember vocabulary with spaced repetition</small></a><a href="/German-Pocket-Teacher/dictation/?level='+l+'"><span class="atlas-bolt">◉</span><b>Dictation challenge</b><small>Listen, type, compare — with German device speech</small></a><a href="/German-Pocket-Teacher/domains/?level='+l+'"><span class="atlas-bolt">✦</span><b>Explore 500-entry domains</b><small>Read, listen, write and speak in context</small></a></section><div class="sectionline"><h2>Study tools</h2><a class="textlink" href="/German-Pocket-Teacher/practice/">Open review</a></div><div class="tiles">'+tools.map(([t,d,i,url],k)=>'<a class="tile" href="'+url+'"><span class="tile-icon tone'+(k+1)+'">'+icon(i,23)+'</span><h3>'+t+'</h3><p>'+d+'</p></a>').join('')+'</div><div class="sectionline"><h2>Your learning path</h2><a class="textlink" href="/German-Pocket-Teacher/courses/">Browse courses</a></div>'+courseCards(units)+'<div class="sectionline"><h2>From your pocket teacher</h2></div><div class="panel panel-pad plus-intro"><img src="/German-Pocket-Teacher/assets/mascot.webp" loading="lazy" alt="German Pocket Teacher mascot"><div><h3>Take your German off-screen</h3><p class="muted">Use a printable study sheet to rehearse a conversation. Then listen for the same expressions in a short video lesson.</p><a class="textlink" href="/German-Pocket-Teacher/resources/">Free study resources</a></div></div><p class="fine progress-note">'+nfmt(counts.entries)+' distinct vocabulary and expression cards · '+counts.lessons+' guided lessons. Your progress is saved in this browser on this device.</p>'
}
export async function courses(){
 const {units}=await data('catalog.v2');
 if(!path[1]){dest.innerHTML=sectionHead('Curriculum','Choose your German course','Never studied German? Start with Pre-A1, then progress through A1, A2, B1 and B2.')+'<section class="fz-course-entry"><div><span>THE ZERO-TO-A1 BRIDGE</span><h2>Pre-A1 · Start from Zero</h2><p>16 short illustrated units covering alphabet sounds, counting 0–100, greetings, first words and mini-conversations.</p></div><a class="fz-primary" href="/German-Pocket-Teacher/pre-a1/">Start learning from zero →</a></section>'+courseCards(units)+'<div class="paper"><h2>Foundation and practice</h2><p>Begin with the complete Pre-A1 pathway, or open a focused practice tool.</p><div class="actions"><a class="button" href="/German-Pocket-Teacher/pre-a1/">Start from Zero</a><a class="button" href="/German-Pocket-Teacher/sounds/">German alphabet</a><a class="button" href="/German-Pocket-Teacher/numbers/">Numbers 1–100</a><a class="button" href="/German-Pocket-Teacher/gym/">Grammar Gym</a><a class="button" href="/German-Pocket-Teacher/daily/">Daily study plan</a></div></div><div class="paper"><h2>Check your starting point</h2><p>Try a checkpoint at a familiar level. Use the feedback on individual skills to choose lessons for revision.</p><a class="button" href="/German-Pocket-Teacher/exams/">Browse assessments</a><a class="button primary" href="/German-Pocket-Teacher/certification/">A1 &amp; A2 timed mock packages · Free</a></div>';return}
 const l=level(path[1]),us=units.filter(u=>u.level===l);set('level',l);
 dest.innerHTML=sectionHead('Learning path · '+l,levelNames[l],levelGoals[l])+levelTabs(l,courseURL)+'<div class="sectionline"><h2>Guided lessons</h2><span class="fine">'+us.filter(u=>finished(u.id)).length+' / '+us.length+' complete</span></div><label class="field">Find a lesson<input id="findLesson" type="search" placeholder="Search this course"></label><div id="sequence" class="sectiongap"></div><div class="actions sectiongap">'+(['A1','A2'].includes(l)?'<a class="button primary" href="/German-Pocket-Teacher/certification/?level='+l+'">'+l+' certificate mock package · 50 free mocks</a>':'')+'<a class="button" href="/German-Pocket-Teacher/exams/?level='+l+'">Take a checkpoint</a><a class="button" href="/German-Pocket-Teacher/library/?level='+l+'">Browse '+l+' vocabulary</a><a class="button" href="/German-Pocket-Teacher/domains/?level='+l+'">Explore '+l+' domains</a></div>';
 function list(){const search=$('#findLesson').value.trim().toLowerCase();const chosen=us.filter(u=>(u.title+' '+u.goal).toLowerCase().includes(search));$('#sequence').innerHTML=chosen.length?'<div class="course-list">'+chosen.map(u=>'<a class="lesson-row" href="'+lessonURL(u.id)+'"><span class="num">'+h(u.id.split('-')[1])+'</span><span><b>'+h(u.title)+'</b><small>'+u.minutes+' min'+(finished(u.id)?' · Completed':'')+'</small></span></a>').join('')+'</div>':empty('No matching lesson','Try a broader search.')}
 $('#findLesson').oninput=list;list()
}
function lessonPair(row){
 const phrase=String(row.en||'');
 if(!hasNewStudyClip(phrase,'en'))return speakPair(row);
 const controls=`<div class="actions gpt-sentence-pace" role="group" aria-label="English translation playback"><button type="button" data-course-english="${h(phrase)}" data-course-speed="normal" aria-label="Hear English at normal speed: ${h(phrase)}">English · Normal</button><button type="button" data-course-english="${h(phrase)}" data-course-speed="slow" aria-label="Hear English at slow speed: ${h(phrase)}">English · Slow</button><span class="fine" role="status"></span></div>`;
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

 const us=units.filter(x=>x.level===u.level),i=us.indexOf(u);set('last:'+u.level,u.id);set('level',u.level);
 const answersKey='lesson-answers:'+u.id,answers=get(answersKey,{})||{};
 const passage=u.reading.map(x=>x.de).join(' '), hasPassage=hasStudyClip(passage);
 dest.innerHTML='<div class="learncol reading-content"><a class="crumb" href="'+courseURL(u.level)+'">'+u.level+' course · '+levelNames[u.level]+'</a>'+sectionHead('Lesson '+(i+1)+' of '+us.length+' · '+u.minutes+' minutes',u.title,u.goal)+'<span class="fine">Before you begin · '+h(u.prerequisite)+'</span><section class="paper"><h2>Understand it</h2><p>'+h(u.intro)+'</p><p>'+h(u.explanation)+'</p>'+lessonPair(u.example)+(u.extra?lessonPair(u.extra):'')+'<aside class="callout"><b>Watch for this</b><br>'+h(u.mistake)+'</aside></section><section class="paper"><h2>Words to keep</h2>'+u.vocabulary.map(lessonPair).join('')+'<a class="textlink" href="/German-Pocket-Teacher/library/?level='+u.level+'">Explore the '+u.level+' word bank</a></section><section class="paper"><h2>'+(hasPassage?'Listen, then read':'Reading passage')+'</h2>'+(hasPassage?'<p>'+h(u.listening)+'</p><div class="actions gpt-sentence-pace" role="group" aria-label="Passage playback speed">'+listen(passage,'Normal','normal')+listen(passage,'Slow','slow')+'<p class="fine" role="status" data-study-playback-status></p></div>':'<p class="fine" data-lesson-transcript-fallback>Audio is not available here yet. Read the German passage and its English translation below.</p>')+'<details'+(hasPassage?'':' open')+'><summary>Read the passage and translation</summary>'+u.reading.map(lessonPair).join('')+'</details><h3 class="sectiongap">Say it aloud</h3><p>'+h(u.speaking)+'</p></section><section class="paper"><h2>Try writing</h2><label class="field">'+h(u.writing)+'<textarea id="draft" maxlength="6000" placeholder="Write in German…"></textarea></label><div class="actions sectiongap"><button id="saveDraft" type="button">Save writing draft</button><span class="fine" id="draftStatus" role="status">Draft is stored only in this browser.</span></div></section><section class="paper"><h2>Lesson check</h2><p class="fine">Choose an answer for every question and press Check answer. Then finish the lesson to save your progress.</p><div id="checks"></div><p class="callout">'+h(u.revision)+'</p><div class="actions"><button class="primary" id="complete"></button><button id="retry">Retry questions</button></div><p id="lessonStatus" class="fine" role="status"></p></section><div class="navrow">'+(i?'<a href="'+lessonURL(us[i-1].id)+'">Previous lesson</a>':'')+'<a href="'+courseURL(u.level)+'">Course overview</a>'+(i+1<us.length?'<a href="'+lessonURL(us[i+1].id)+'">Next lesson</a>':'<a href="/German-Pocket-Teacher/exams/?level='+u.level+'">Level assessment</a>')+'</div></div>';
 bindLessonEnglish();
 $('#draft').value=get('draft:'+u.id,'');
 $('#draft').oninput=e=>{if(set('draft:'+u.id,e.target.value))$('#draftStatus').textContent='Draft autosaved in this browser.'};
 $('#saveDraft').onclick=()=>{$('#draftStatus').textContent=set('draft:'+u.id,$('#draft').value)?'Writing draft saved on this device.':'Could not save draft. Check browser storage.'};
 const button=$('#complete'),status=$('#lessonStatus');
 function update(){
  const done=finished(u.id),count=u.questions.filter((q,i)=>Number.isInteger(answers[i])).length,attempted=count===u.questions.length;
  button.textContent=done?'Completed · reopen lesson':'Save & finish lesson';button.disabled=false;
  status.textContent=done?'Lesson recorded as completed on this device.':attempted?'All '+count+' answers checked. Press Save & finish lesson to complete.':count+' of '+u.questions.length+' answers checked. Choose and check the remaining '+(u.questions.length-count)+' answer(s) before finishing.';
 }
 function attachChecks(){bindQuestions($('#checks'),u.questions,answers,()=>{set(answersKey,answers);update()})}attachChecks();
 button.onclick=()=>{
  if(!finished(u.id)&&!u.questions.every((q,i)=>Number.isInteger(answers[i]))){
   status.textContent='Lesson not yet submitted: check each remaining answer before finishing.';
   const first=u.questions.findIndex((q,i)=>!Number.isInteger(answers[i]));
   const box=$('#checks').children[first];box?.scrollIntoView({block:'center',behavior:'smooth'});
   box?.querySelector('button:not([disabled])')?.focus();return
  }
  const next=!finished(u.id);if(!set('lesson:'+u.id,next)){status.textContent='Could not save progress: check browser storage.';return}
  if(next){logEvent('lesson:'+u.id);if(us.every(v=>finished(v.id)))message('All lessons in '+u.level+' are complete. Your level assessment is ready.')}update()
 };
 $('#retry').onclick=()=>{for(const k of Object.keys(answers))delete answers[k];set(answersKey,answers);attachChecks();update()};update()
}
