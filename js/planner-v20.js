import {applicationStats} from './application.js';
import {activity as recallActivity} from './recall.js?v=academy31';
import {c1Lessons} from './seminar-index.js';
import {$,h,data,get,set,finished,activeLevel,localDay,eventsToday,lessonURL,sectionHead,levelNames,levels,message} from './core.js';
const key='atlas:v20:plan';
const plans=['Everyday German','Certificate preparation','Work and study'];
export function cleanPlan(raw,defaultLevel='A1'){
 const p=raw&&typeof raw==='object'?raw:{};
 return {level:['Pre-A1',...levels,'C1'].includes(p.level)?p.level:defaultLevel,minutes:[10,15,20,30,45,60].includes(p.minutes)?p.minutes:30,goal:plans.includes(p.goal)?p.goal:plans[0]};
}
export function studySteps(p,units,foundation,read,done,day=new Date()){
 const l=p.level==='Pre-A1'?'A1':p.level;
 const dayIndex=(day.getDay()+6)%7;
 const selected=units.filter(u=>u.level===l),u=selected.find(u=>!done(u.id)&&u.id===read('last:'+l))||selected.find(u=>!done(u.id))||selected[dayIndex%selected.length];
 const f=foundation.find(u=>u.id===read('foundation:last-unit')&&!read('foundation:done:'+u.id,false))||foundation.find(u=>!read('foundation:done:'+u.id,false))||foundation[dayIndex%foundation.length];
 const split={10:[5,2,3],20:[9,4,7],15:[7,3,5],30:[12,6,12],45:[18,9,18],60:[24,12,24]}[p.minutes];
 const paper={id:'focus',minutes:split[2],title:l+' four-skill practice',url:'/German-Pocket-Teacher/academy/?papers='+l};
 if(l==='C1'&&u) {
  const tasks=['Read and check the evidence','Listen to a second source','Draft a response','Defend a position aloud','Practise expressions','Review the audio','Revise a response'];
  const step=['read','listen','respond','respond','phrases','listen','respond'][dayIndex];
  return [{id:'lesson',minutes:split[0],title:u.title,url:u.url},{id:'recall',minutes:split[1],title:'Recall C1 expressions',url:'/German-Pocket-Teacher/courses/C1/?practice=phrases'},p.goal==='Certificate preparation'?paper:{id:'focus',minutes:split[2],title:tasks[dayIndex],url:u.url+'&step='+step}];
 }
 const focus=['reading','listening','writing','speaking','grammar','listening','review'][dayIndex];
 const skill=p.level==='Pre-A1'?'foundation':p.goal==='Certificate preparation'&&['A1','A2'].includes(l)?'exam':p.goal==='Work and study'&&dayIndex===4?'domains':focus;
 const map={reading:['Read a graded text','/German-Pocket-Teacher/reading/?level='+l],listening:['Listen and answer','/German-Pocket-Teacher/listening/?level='+l],writing:['Write a short response','/German-Pocket-Teacher/writing/?level='+l],speaking:['Practise a spoken response','/German-Pocket-Teacher/speaking/?level='+l],grammar:['Practise grammar','/German-Pocket-Teacher/grammar/?level='+l],review:['Retrieve difficult words','/German-Pocket-Teacher/review/?level='+l],exam:['Review exam skills','/German-Pocket-Teacher/certification/dashboard/?level='+l],domains:['Practise workplace situations','/German-Pocket-Teacher/domains/?level='+l],foundation:['Practise numbers and sounds','/German-Pocket-Teacher/pre-a1/?lab=numbers']};
 return [{id:'lesson',minutes:split[0],title:p.level==='Pre-A1'?(f?.title||'Foundation lesson'):(u?.title||'Guided lesson'),url:p.level==='Pre-A1'?(f?'/German-Pocket-Teacher/pre-a1/?unit='+encodeURIComponent(f.id):'/German-Pocket-Teacher/pre-a1/'):(u?lessonURL(u.id):'/German-Pocket-Teacher/courses/'+l+'/')},{id:'recall',minutes:split[1],title:'Review vocabulary from memory',url:'/German-Pocket-Teacher/practice/?level='+l},p.goal==='Certificate preparation'&&['B1','B2'].includes(l)?paper:{id:'focus',minutes:split[2],title:map[skill][0],url:map[skill][1]}];
}
export async function planner(){
 const dest=$('#app'),[catalog,foundation,lex]=await Promise.all([data('catalog.v2'),data('foundation-v16'),data('lexicon.v2')]);
 const guided=[...catalog.units,...c1Lessons];
 const recent=get('atlas:recent',[])[0],fallback=recent?.startsWith?.('start-')?'Pre-A1':recent?.split?.('-')[0];
 let p=cleanPlan(get(key,{}),['Pre-A1',...levels,'C1'].includes(fallback)?fallback:activeLevel());const day=localDay();const stateKey='atlas:v20:check:'+day;
 dest.innerHTML=sectionHead('Your learning · Local study planner','A plan that fits your day','Choose a level, a purpose and a time budget. Your next lesson is based on saved progress, not a predicted proficiency score.')+`<div class="v20-planner-layout"><section class="v20-surface"><h2>Set your learning rhythm</h2><form id="v20PlanForm"><label>Current learning level<select id="v20Level">${['Pre-A1',...levels,'C1'].map(l=>`<option>${l}</option>`).join('')}</select></label><label>Daily time budget<select id="v20Minutes">${[10,15,20,30,45,60].map(n=>`<option value="${n}">${n} minutes</option>`).join('')}</select></label><label>Learning purpose<select id="v20Goal">${plans.map(s=>`<option>${h(s)}</option>`).join('')}</select></label><button type="submit" class="button primary">Save my study plan</button></form><p class="fine">This is a flexible recommendation, not a placement test. For an assessment, <a href="/German-Pocket-Teacher/exams/">try an A1–B2 checkpoint</a>.</p><p role="status" id="v20PlanStatus"></p></section><section class="v20-surface" id="v20Today" aria-label="Your study schedule"></section></div><section class="v20-surface" id="v20Evidence"></section><section class="v20-surface"><h2>Learning continuity</h2><p>Your preferences, plan checkmarks and existing progress are stored in this browser. Checkmarks are self-reported; they do not award mastery or change exam scores.</p><a class="button" href="/German-Pocket-Teacher/resources/">Export or restore progress</a> <a class="button" href="/German-Pocket-Teacher/insights/">Open learning history</a></section>`;
 $('#v20Level').value=p.level;$('#v20Minutes').value=String(p.minutes);$('#v20Goal').value=p.goal;
 function draw(){
  const steps=studySteps(p,guided,foundation.units,get,finished),marks=get(stateKey,{})||{},sig=p.level+'|'+p.goal+'|'+p.minutes;
  const duePractice=applicationStats().due.length+recallActivity().due.length+lex.entries.filter(x=>{const r=get('review:'+x.id);return r?.box&&Number.isFinite(r.due)&&r.due<=Date.now()}).length;
  if(duePractice) steps[1]={...steps[1],url:'/German-Pocket-Teacher/academy/?review=1',title:duePractice+' due for review'};
  const checked=marks.sig===sig&&Array.isArray(marks.ids)?marks.ids:[];
  $('#v20Today').innerHTML=`<div class="v20-overline">${h(new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))}</div><h2>Today's study session</h2><p>${h(p.level)} · ${p.minutes} minutes · ${h(p.goal)}</p><progress value="${steps.filter(s=>checked.includes(s.id)).length}" max="3" aria-label="Self-reported plan completion"></progress><div class="v20-plan-list">${steps.map((s,i)=>`<article><label><input type="checkbox" data-plan-step="${s.id}" ${checked.includes(s.id)?'checked':''}><span class="v20-stepno">0${i+1}</span><span><strong>${h(s.title)}</strong><small>${s.minutes} min · ${checked.includes(s.id)?'Marked done':'Not marked'}</small></span></label><a href="${h(s.url)}" class="button tiny">Open</a></article>`).join('')}</div><p class="fine">Mark a task after you finish it. Suggested time is a budget, not time tracked.</p>`;
  $('#v20Today').onchange=e=>{if(!e.target.matches('[data-plan-step]'))return;const ids=new Set(checked);e.target.checked?ids.add(e.target.dataset.planStep):ids.delete(e.target.dataset.planStep);if(set(stateKey,{sig,ids:[...ids]})){draw();$('#v20Today').querySelector('[data-plan-step="'+e.target.dataset.planStep+'"]')?.focus()}else draw()};
  const done=guided.filter(u=>finished(u.id)).length,fd=foundation.units.filter(u=>get('foundation:done:'+u.id,false)).length;
  const saved=lex.entries.filter(x=>get('save:'+x.id,false)).length,now=Date.now(),due=lex.entries.filter(x=>{const r=get('review:'+x.id);return r&&Number.isFinite(r.due)&&r.due<=now}).length;
  const activity=eventsToday();$('#v20Evidence').innerHTML=`<h2>Recorded learning activity</h2><div class="v20-metrics"><div><strong>${fd}/${foundation.units.length}</strong><span>Foundation units completed</span></div><div><strong>${done}/${guided.length}</strong><span>Guided lessons completed</span></div><div><strong>${saved}</strong><span>Saved vocabulary entries</span></div><div><strong>${due}</strong><span>Previously reviewed words due</span></div></div><p class="fine">${activity.length} distinct study-event records today. This is activity data, not a proficiency assessment.</p><a class="button" href="${p.level==='C1'?'/German-Pocket-Teacher/courses/C1/?practice=phrases':'/German-Pocket-Teacher/practice/?level='+(p.level==='Pre-A1'?'A1':p.level)}">Open recall practice</a>`;
 }
 $('#v20PlanForm').onsubmit=e=>{e.preventDefault();const next=cleanPlan({level:$('#v20Level').value,minutes:+$('#v20Minutes').value,goal:$('#v20Goal').value},activeLevel());if(!set(key,next)){ $('#v20PlanStatus').textContent='Could not save your plan. Check browser storage.';return;}p=next;if(levels.includes(p.level))set('level',p.level);$('#v20PlanStatus').textContent='Study plan saved on this device.';draw()};draw();
}
