import {$,h,data,activeLevel,get,finished,lessonURL,levelNames,levelGoals,levels} from './core.js';
const desk=$('#app');
const descriptions={
 'Pre-A1':'Letters, sounds, numbers, and first greetings.',
 A1:'Introduce yourself and understand simple everyday German.',
 A2:'Handle errands, appointments, and everyday conversations.',
 B1:'Tell stories, explain plans, and talk through familiar problems.',
 B2:'Follow longer arguments and express a clear point of view.'
};
const skills=[['Reading','Read a short text and check your understanding.','reading','Lesen'],['Listening','Hear German in context and test what you understood.','listening','Hören'],['Writing','Write a response and compare it with an example.','writing','Schreiben'],['Speaking','Rehearse a conversation and practise saying it aloud.','speaking','Sprechen']];
function levelTile(label,name,href,n,total){return '<a class="gpt-step" href="'+href+'"><span class="gpt-code">'+label+'</span><strong>'+h(name)+'</strong><p>'+descriptions[label]+'</p><div><progress aria-label="'+label+' lessons completed" value="'+n+'" max="'+Math.max(1,total)+'"></progress><small>'+n+' of '+total+' complete</small></div></a>'}
export async function academyHome(){
 const [catalog,foundation]=await Promise.all([data('catalog.v2'),data('foundation-v16')]);
 const units=catalog.units,l=activeLevel(),active=units.filter(u=>u.level===l),found=foundation.units;
 const preDone=found.filter(u=>get('foundation:done:'+u.id,false)).length;
 const courseDone=units.filter(u=>finished(u.id)).length;
 const pinned=get('last:'+l,null), guided=active.find(u=>u.id===pinned&&!finished(u.id))||active.find(u=>!finished(u.id));
 const foundationPin=get('foundation:last-unit',null);
 const pinnedFoundation=found.find(u=>u.id===foundationPin&&!get('foundation:done:'+u.id,false));
 const nextFoundation=pinnedFoundation||found.find(u=>!get('foundation:done:'+u.id,false));
 const foundationHref=nextFoundation?'/German-Pocket-Teacher/pre-a1/?unit='+encodeURIComponent(nextFoundation.id):'/German-Pocket-Teacher/pre-a1/';
 const useCourse=Boolean(pinned||courseDone||preDone===found.length);
 const next=useCourse?{label:guided?(pinned===guided.id?'Resume lesson':'Continue '+l):'Review '+l,title:guided?.title||levelNames[l],detail:guided?.goal||'You have completed this level on this device.',href:guided?lessonURL(guided.id):'/German-Pocket-Teacher/courses/'+l+'/',stage:l}:{label:foundationPin||preDone?'Resume foundations':'Start from zero',title:nextFoundation?.title||'German foundations',detail:'Start with letters, sounds, numbers, and your first German phrases.',href:foundationHref,stage:'Pre-A1'};
 const total=units.length+found.length,complete=preDone+courseDone;
 desk.innerHTML=`
 <section class="gpt-welcome" aria-labelledby="gpt-welcome-title">
   <div class="gpt-welcome-copy"><p class="gpt-eyebrow">THE GERMAN LEARNING PATH</p><h1 id="gpt-welcome-title">German, one<br> <em>real step</em> at a time.</h1><p>Start with your first words, practise useful German, and work toward B2 at your own pace.</p>
   <div class="gpt-actions"><a class="button primary" id="gpt-start" href="${next.href}">${next.label}</a><a class="button" href="#gpt-journey">Choose your level</a></div><small>No account needed. Progress is saved in this browser.</small></div>
   <figure class="gpt-stage" aria-label="Illustration of the German Study Atlas"><div class="gpt-stage-depth" aria-hidden="true"></div><div class="gpt-stage-face"><img class="study-atlas-art" alt="" src="/German-Pocket-Teacher/assets/study-atlas.svg" width="640" height="492" fetchpriority="high"><figcaption><span>DE / EN</span><strong>Hallo, Deutsch.</strong><small>From the first sound to a real conversation.</small></figcaption></div><span class="gpt-stage-chip" aria-hidden="true">PRE‑A1 → B2</span></figure>
 </section>
 <section class="gpt-next" aria-labelledby="gpt-next-title"><div><p class="gpt-eyebrow">${next.stage} · YOUR NEXT STEP</p><h2 id="gpt-next-title">${h(next.title)}</h2><p>${h(next.detail)}</p><a href="${next.href}" class="button primary">Open your next lesson</a></div><aside><strong>${complete} of ${total} lessons completed</strong><progress aria-label="Your progress on this device" value="${complete}" max="${Math.max(1,total)}"></progress><a href="/German-Pocket-Teacher/resources/">Back up or move your progress</a></aside></section>
 <section class="gpt-section" id="gpt-journey" aria-labelledby="gpt-journey-title"><header><p class="gpt-eyebrow">01 · Learn</p><h2 id="gpt-journey-title">Choose your level</h2><p>New to German? Start with Pre-A1. Already studying? Open the level you need.</p></header><div class="gpt-course-grid">${levelTile('Pre-A1','Start from zero',foundationHref,preDone,found.length)}${levels.map(x=>{const list=units.filter(u=>u.level===x);return levelTile(x,levelNames[x],'/German-Pocket-Teacher/courses/'+x+'/',list.filter(u=>finished(u.id)).length,list.length)}).join('')}</div></section>
 <section class="gpt-section" aria-labelledby="gpt-skills-title"><header><p class="gpt-eyebrow">02 · Practise</p><h2 id="gpt-skills-title">Build the four skills</h2><p>Practise alongside your course, at the same level you’re studying.</p></header><div class="gpt-skill-grid">${skills.map(([title,detail,route,de])=>'<a class="gpt-skill" href="/German-Pocket-Teacher/'+route+'/?level='+l+'"><small lang="de">'+de+'</small><strong>'+title+'</strong><p>'+detail+'</p></a>').join('')}</div></section>
 <section class="gpt-section gpt-explore" aria-labelledby="gpt-review-title"><div><p class="gpt-eyebrow">03 · Review</p><h2 id="gpt-review-title">Make German stick</h2><p>Review vocabulary through flashcards and active recall.</p><a class="button" href="/German-Pocket-Teacher/review/">Review flashcards</a> <a href="/German-Pocket-Teacher/library/">Browse vocabulary</a></div><div><p class="gpt-eyebrow">04 · Check your progress</p><h2>Prepare for an exam</h2><p>Find your weak areas, practise the four skills, then try a timed A1 or A2 mock. These are independent study materials, not official exams.</p><a class="button" href="/German-Pocket-Teacher/certification/roadmap/">Open the prep roadmap</a> <a href="/German-Pocket-Teacher/certification/#online-mocks">Browse mock tests</a></div></section>
 <details class="gpt-tools"><summary>More study tools and resources</summary><div>${[['Study planner','/German-Pocket-Teacher/planner/'],['Grammar','/German-Pocket-Teacher/grammar/'],['Everyday topics','/German-Pocket-Teacher/domains/'],['Dictation','/German-Pocket-Teacher/dictation/'],['German sounds','/German-Pocket-Teacher/sounds/'],['Vocabulary notebook','/German-Pocket-Teacher/notebook/'],['Study resources','/German-Pocket-Teacher/resources/'],['Learning method','/German-Pocket-Teacher/method/']].map(([t,a])=>'<a href="'+a+'">'+t+'</a>').join('')}</div></details>`;
}
