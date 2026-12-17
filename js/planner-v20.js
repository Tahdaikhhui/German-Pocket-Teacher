import { c2Lessons, c2Resume } from "./c2-index.js?v=1";
import {c1Lessons} from './seminar-index.js';
import {$,h,data,get,set,finished,activeLevel,localDay,eventsToday,lessonURL,levels} from './core.js';
const key='atlas:v20:plan';
const plans=['Everyday German','Certificate preparation','Work and study'];
export function cleanPlan(raw,defaultLevel='A1'){
 const p=raw&&typeof raw==='object'?raw:{};
 return {level:['Pre-A1',...levels,'C1','C2'].includes(p.level)?p.level:defaultLevel,minutes:[10,15,20,30,45,60].includes(p.minutes)?p.minutes:30,goal:plans.includes(p.goal)?p.goal:plans[0]};
}
export function studySteps(p,units,foundation,read,done,day=new Date()){
 const l=p.level==='Pre-A1'?'A1':p.level;
 const dayIndex=(day.getDay()+6)%7;
 const selected=units.filter(u=>u.level===l),u=selected.find(u=>!done(u.id)&&u.id===read('last:'+l))||selected.find(u=>!done(u.id))||selected[dayIndex%selected.length];
 const f=foundation.find(u=>!read('foundation:done:'+u.id,false))||foundation[dayIndex%foundation.length];
 const split={10:[5,2,3],20:[9,4,7],15:[7,3,5],30:[12,6,12],45:[18,9,18],60:[24,12,24]}[p.minutes];
 if(l.startsWith('C')&&u) {
  const tasks=['Read and check the evidence','Listen to a second source','Draft a response','Defend a position aloud','Practise expressions','Review the audio','Revise a response'];
  const step=['read','listen','respond',l==='C2'?'speak':'respond','phrases','listen','respond'][dayIndex];
  return [{id:'lesson',minutes:split[0],title:u.title,url:u.url+(l==='C2'?c2Resume(u.id,read,done(u.id)):'')},{id:'recall',minutes:split[1],title:'Recall '+l+' expressions',url:'/German-Pocket-Teacher/courses/'+l+'/?practice=phrases'},{id:'focus',minutes:split[2],title:tasks[dayIndex],url:u.url+'&step='+step}];
 }
 const focus=['reading','listening','writing','speaking','grammar','listening','review'][dayIndex];
 const skill=p.level==='Pre-A1'?'foundation':p.goal==='Certificate preparation'&&['A1','A2'].includes(l)?'exam':p.goal==='Work and study'&&dayIndex===4?'domains':focus;
 const map={reading:['Read a graded text','/German-Pocket-Teacher/reading/?level='+l],listening:['Listen and answer','/German-Pocket-Teacher/listening/?level='+l],writing:['Write a short response','/German-Pocket-Teacher/writing/?level='+l],speaking:['Practise a spoken response','/German-Pocket-Teacher/speaking/?level='+l],grammar:['Practise grammar','/German-Pocket-Teacher/grammar/?level='+l],review:['Retrieve difficult words','/German-Pocket-Teacher/review/?level='+l],exam:['Review exam skills','/German-Pocket-Teacher/certification/dashboard/?level='+l],domains:['Practise workplace situations','/German-Pocket-Teacher/domains/?level='+l],foundation:['Practise numbers and sounds','/German-Pocket-Teacher/pre-a1/?lab=numbers']};
 return [{id:'lesson',minutes:split[0],title:p.level==='Pre-A1'?(f?.title||'Foundation lesson'):(u?.title||'Guided lesson'),url:p.level==='Pre-A1'?(f?'/German-Pocket-Teacher/pre-a1/?unit='+encodeURIComponent(f.id):'/German-Pocket-Teacher/pre-a1/'):(u?lessonURL(u.id):'/German-Pocket-Teacher/courses/'+l+'/')},{id:'recall',minutes:split[1],title:'Review vocabulary from memory',url:'/German-Pocket-Teacher/practice/?level='+l},{id:'focus',minutes:split[2],title:map[skill][0],url:map[skill][1]}];
}
export async function planner(){
 // Start the optional module in parallel. A stalled practice download
 // must never prevent someone from reaching the original planner.
 const extension = import("./today-plan.js?v=1").catch(()=>null);
 const dest=$('#app'),[catalog,foundation,lex]=await Promise.all([data('catalog.v2'),data('foundation-v16'),data('lexicon.v2')]);
 const guided=[...catalog.units,...c1Lessons,...c2Lessons];
 let timer;
 const optional=extension.then(async adaptive=>adaptive && ({
   adaptive, materials:await adaptive.loadPractice(guided,foundation.units,lex.entries)
 })).catch(()=>null);
 const {adaptive,materials}=await Promise.race([
   optional,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),6500)})
 ]) || {};
 clearTimeout(timer);
 let p=cleanPlan(get(key,{}),/^C2-/.test(get('atlas:recent',[])[0])?'C2':/^C1-/.test(get('atlas:recent',[])[0])?'C1':activeLevel());
 dest.innerHTML=`<header class="ap-intro"><div><p class="eyebrow" id="planDay"></p><h1>My German plan</h1><p id="planSummary"></p></div><a href="#planSettings" class="ap-edit">Edit plan</a></header><p role="status" id="planNotice"></p><div class="ap-layout"><section class="v20-surface" id="v20Today" aria-label="Your study schedule"></section><section class="v20-surface" id="planSettings" tabindex="-1"><h2>Your settings</h2><form id="v20PlanForm"><label>Current learning level<select id="v20Level">${['Pre-A1',...levels,'C1','C2'].map(l=>`<option>${l}</option>`).join('')}</select></label><label>Daily time budget<select id="v20Minutes">${[10,15,20,30,45,60].map(n=>`<option value="${n}">${n} minutes</option>`).join('')}</select></label><label>Learning purpose<select id="v20Goal">${plans.map(s=>`<option>${h(s)}</option>`).join('')}</select></label><button type="submit" class="button primary">Save my study plan</button></form><p class="fine">For an assessment, <a href="/German-Pocket-Teacher/exams/">try an A1–B2 checkpoint</a>.</p><p role="status" id="v20PlanStatus"></p></section></div><section class="v20-surface" id="planSkills" tabindex="-1" hidden></section><section class="v20-surface" id="v20Evidence"></section><section class="v20-surface"><h2>Learning continuity</h2><p>Your preferences, plan checkmarks and existing progress are stored in this browser. Checkmarks only track your study plan. Exam scores and mastery records are separate.</p><a class="button" href="/German-Pocket-Teacher/resources/">Export or restore progress</a> <a class="button" href="/German-Pocket-Teacher/insights/">Open learning history</a></section>`;
 $('#v20Level').value=p.level;$('#v20Minutes').value=String(p.minutes);$('#v20Goal').value=p.goal;
 function draw(){
  $('#planDay').textContent=new Date().toLocaleDateString("en",{weekday:"long",month:"short",day:"numeric"});
  $('#planSummary').textContent=p.level+" · "+p.minutes+" min · "+p.goal;
  const steps=studySteps(p,guided,foundation.units,get,finished);
  $('#planSkills').hidden=!materials;
  if(materials) {
   adaptive.today(p,plans.indexOf(p.goal),steps,materials,draw);
  } else {
  $('#planNotice').textContent='Personalised suggestions are temporarily unavailable. Here is your regular schedule. Reload to retry.';
  const stateKey='atlas:v20:check:'+localDay(),marks=get(stateKey,{})||{},sig=p.level+'|'+p.goal+'|'+p.minutes;
  const checked=marks.sig===sig&&Array.isArray(marks.ids)?marks.ids:[];
  $('#v20Today').innerHTML=`<div class="v20-overline">${h(new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))}</div><h2>Today's study session</h2><p>${h(p.level)} · ${p.minutes} minutes · ${h(p.goal)}</p><progress value="${steps.filter(s=>checked.includes(s.id)).length}" max="3" aria-label="Self-reported plan completion"></progress><div class="v20-plan-list">${steps.map((s,i)=>`<article><label><input type="checkbox" data-plan-step="${s.id}" ${checked.includes(s.id)?'checked':''}><span class="v20-stepno">0${i+1}</span><span><strong>${h(s.title)}</strong><small>${s.minutes} min · ${checked.includes(s.id)?'Marked done':'Not marked'}</small></span></label><a href="${h(s.url)}" class="button tiny">Open</a></article>`).join('')}</div><p class="fine">Mark a task after you finish it. Suggested time is a budget, not time tracked.</p>`;
  $('#v20Today').onchange=e=>{if(!e.target.matches('[data-plan-step]'))return;const ids=new Set(checked);e.target.checked?ids.add(e.target.dataset.planStep):ids.delete(e.target.dataset.planStep);if(set(stateKey,{sig,ids:[...ids]})){draw();$('#v20Today').querySelector('[data-plan-step="'+e.target.dataset.planStep+'"]')?.focus()}else draw()};
  }
  const done=guided.filter(u=>finished(u.id)).length,fd=foundation.units.filter(u=>get('foundation:done:'+u.id,false)).length;
  const saved=lex.entries.filter(x=>get('save:'+x.id,false)).length,now=Date.now(),due=lex.entries.filter(x=>{const r=get('review:'+x.id);return r&&Number.isFinite(r.due)&&r.due<=now}).length;
  const activity=eventsToday();$('#v20Evidence').innerHTML=`<h2>Recorded learning activity</h2><div class="v20-metrics"><div><strong>${fd}/${foundation.units.length}</strong><span>Foundation units completed</span></div><div><strong>${done}/${guided.length}</strong><span>Guided lessons completed</span></div><div><strong>${saved}</strong><span>Saved vocabulary entries</span></div><div><strong>${due}</strong><span>Previously reviewed words due</span></div></div><p class="fine">${activity.length} distinct study-event records today. This is activity data, not a proficiency assessment.</p><a class="button" href="${p.level.startsWith('C')?'/German-Pocket-Teacher/courses/'+p.level+'/?practice=phrases':'/German-Pocket-Teacher/practice/?level='+(p.level==='Pre-A1'?'A1':p.level)}">Open recall practice</a>`;
 }
 $('#v20PlanForm').onsubmit=e=>{e.preventDefault();const next=cleanPlan({level:$('#v20Level').value,minutes:+$('#v20Minutes').value,goal:$('#v20Goal').value},activeLevel());if(!set(key,next)){ $('#v20PlanStatus').textContent='Could not save your plan. Check browser storage.';return;}p=next;if(levels.includes(p.level))set('level',p.level);$('#v20PlanStatus').textContent='Study plan saved on this device.';$('#planNotice').textContent='';draw();$('#v20Today').scrollIntoView({block:'start',behavior:'instant'})};draw();
 const refresh=()=>{if(document.visibilityState==="visible")draw()};
 window.addEventListener("pageshow",e=>{if(e.persisted)refresh()});
 document.addEventListener("visibilitychange",refresh);
 let queued;
 window.addEventListener("storage",e=>{
   if(e.key?.startsWith("pocket2:")) {
     clearTimeout(queued);
     queued=setTimeout(refresh,120);
   }
 });
}
