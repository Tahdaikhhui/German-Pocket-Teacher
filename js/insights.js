import {practiceLink} from './recall.js?v=academy31';
import {applicationStats} from "./application.js";
import {overview} from './overview.js';
import {$,h,data,params,level,levels,activeLevel,get,set,sectionHead,localDay} from './core.js';

// V13 Progress Observatory: only reads local records actually recorded by the app.
const root=$('#app');
const skills=['sentences','reading','listening','writing','speaking'];
const dayOffset=(n)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return localDay(d)};
function dailyEvents(day){let total=0;try{for(const k of Object.keys(localStorage))if(k.startsWith('pocket2:event:'+day+':'))total++}catch{}return total}
function reviewed(day){const a=get('atlas:daily:'+day,[]);return Array.isArray(a)?a.length:0}
function missions(day){const a=get('mission:daily:'+day,[]);return Array.isArray(a)?a.length:0}
function activity(day){return dailyEvents(day)+reviewed(day)+missions(day)}
function streak(){let s=0;for(let i=0;i<366;i++){const d=dayOffset(-i);if(!activity(d)){if(i===0)continue;break}s++}return s}
function progress(d){return skills.filter(s=>get('domain:'+d.id+':done:'+(s==='sentences'?'sentences-v14':s),false)===true).length}
function missionsDone(ds){return ds.filter(d=>get('mission:'+d.id,null)?.complete===true).length}
export async function insights(){
 const domains=(await data('domains-v14')).domains;let l=level(params.get('level')||activeLevel());
 const actions=activity(localDay()),dailyGoal=Number(get('atlas:activity-goal',3))||3;
 const reviewedAll=(()=>{let n=0;try{for(const k of Object.keys(localStorage))if(k.startsWith('pocket2:atlas:card:'))n++}catch{}return n})();
 const application=applicationStats(),point=get('atlas:starting-point',{}),choice=['Pre-A1',...levels,'C1'].includes(point.level)?point.level:null;
 const papers=['B1-1','B1-2','B2-1','B2-2','C1-1','C1-2'].map(id=>{
  const state=get("atlas:paper:"+id,{});
  if(!['running','expired','submitted'].includes(state.state))return '';
  const [level,n]=id.split('-');
  return '<a href="/German-Pocket-Teacher/academy/?papers='+level+'&paper='+id+'">'+level+' · Paper '+n+(state.state==='running'?' · Open':' · Results')+'</a>'
 }).join('');
 const totalSections=domains.reduce((s,d)=>s+progress(d),0);
 root.innerHTML=sectionHead('Saved on this device','My progress','Follow your course, review recent practice and pick up where you left off.')+await overview()+
 `<div class="twocol"><section class="paper"><h2>Independent practice</h2><p>${application.solved} answered without help · ${application.remembered} recalled on a later day · ${application.due.length} due now</p>
 <div class="actions"><a href="/German-Pocket-Teacher/academy/?review=1">Mistake notebook</a><a href="/German-Pocket-Teacher/academy/?place=1">${choice?'Placement · '+choice:'Find my level'}</a></div></section>
 <section class="paper"><h2>Four-skill papers</h2><p>${papers?'Return to your latest attempts.':'Practise reading, listening, writing and speaking in a single session.'}</p><div class="actions">${papers}<a href="/German-Pocket-Teacher/academy/?papers=B1">Browse B1–C1 papers</a></div></section></div>
 <h2>Practice history</h2><section class="v13-stat-grid">
 <article class="v13-stat"><span>DOMAIN PRACTICE SECTIONS</span><strong>${totalSections}<small> / ${domains.length*5}</small></strong><p>Five skills tracked per domain</p></article>
 <article class="v13-stat"><span>MISSIONS COMPLETED</span><strong>${missionsDone(domains)}</strong><p>Guided multi-skill sessions</p></article>
 <article class="v13-stat"><span>REVIEW CARDS STARTED</span><strong>${reviewedAll}</strong><p>Distinct scheduled card IDs</p></article>
 <article class="v13-stat"><span>STUDY-ACTIVITY STREAK</span><strong>${streak()}<small> day${streak()===1?'':'s'}</small></strong><p>Based on saved events and review history</p></article></section>
 <div class="v13-insights-grid"><section class="paper v13-insights-panel"><div class="v13-panel-top"><div><span class="v13-overline">YOUR RECENT PATTERN</span><h2>Last 14 days</h2></div><span class="v13-quiet">Activity indicators, not time spent</span></div><div class="v13-activity" id="insightsActivity"></div><p class="fine">A day is marked active if the site has recorded a lesson/practice event, a review card, or a completed mission. Older activity may not have timestamps, so it cannot appear here.</p></section>
 <section class="paper v13-insights-panel"><div class="v13-panel-top"><div><span class="v13-overline">DAILY PRACTICE</span><h2>Today's activity</h2></div><span class="v13-quiet">${actions} recorded actions</span></div><div class="v13-donut" style="--part:${Math.min(100,Math.round(actions/dailyGoal*100))}%"><div><strong>${actions}</strong><small>of ${dailyGoal} goal</small></div></div><label class="field">Daily target (recorded actions)<select id="insightsGoal"><option value="3">3 actions</option><option value="5">5 actions</option><option value="10">10 actions</option></select></label><p class="fine">Some activities produce more than one event. This is a flexible habit reminder, not a formal measure of study quality.</p></section></div>
 <section class="paper v13-insights-panel"><div class="v13-panel-top"><div><span class="v13-overline">SKILL MAP</span><h2>Domain progress</h2></div><label class="field">Level<select id="insightsLevel">${levels.map(x=>`<option>${x}</option>`).join('')}</select></label></div><p>Each cell is a real learning domain. The five segments represent sentences, reading, listening, writing and speaking marked practised on this device.</p><div id="insightsDomains" class="v13-progress-map"></div></section>
 <section class="v13-next-grid"><a href="/German-Pocket-Teacher/mission/?level=${l}"><span>01 · FOCUSED SESSION</span><b>Launch Mission Control</b><small>Active recall, listening, reading and production</small></a><a href="/German-Pocket-Teacher/sentences/?level=${l}"><span>02 · SEARCH EVERY SENTENCE</span><b>Explore Sentence Observatory</b><small>Find, hear, save and practise in context</small></a><a href="/German-Pocket-Teacher/resources/"><span>03 · PROTECT YOUR PROGRESS</span><b>Export a private backup</b><small>Transfer your locally saved learning to another browser</small></a></section>`;
 root.insertAdjacentHTML("beforeend",practiceLink(l,true)+`<div class="practice-invite"><a href="/German-Pocket-Teacher/academy/?review=1">Mistake notebook and milestones</a></div>`);
 const days=Array.from({length:14},(_,i)=>dayOffset(i-13));const arr=days.map(d=>({day:d,count:activity(d)})),max=Math.max(1,...arr.map(x=>x.count));
 $('#insightsActivity').innerHTML=arr.map((o,i)=>`<div class="v13-activity-day"><span role="img" class="v13-bar" style="height:${(o.count?Math.max(5,Math.round(o.count/max*100)):0)}%" aria-label="${h(o.day)}: ${o.count} actions" title="${h(o.day)} · ${o.count} recorded actions"></span><small>${i%2===0?o.day.slice(8):'·'}</small></div>`).join('');
 const select=$('#insightsGoal');select.value=String([3,5,10].includes(dailyGoal)?dailyGoal:3);
 select.onchange=e=>{set('atlas:activity-goal',Number(e.target.value));const val=Number(e.target.value);$('.v13-donut').style.setProperty('--part',Math.min(100,Math.round(actions/val*100))+'%');$('.v13-donut small').textContent='of '+val+' goal'};
 function draw(){const ds=domains.filter(d=>d.level===l);$('#insightsDomains').innerHTML=ds.map(d=>{const p=progress(d),m=get('mission:'+d.id,null)?.complete===true;
  return `<a class="v13-map-card" href="/German-Pocket-Teacher/domains/?level=${d.level}&domain=${encodeURIComponent(d.id)}"><span>${h(d.level)} · ${p} / 5 ${m?'· MISSION ✓':''}</span><strong>${h(d.title)}</strong><div class="v13-skill-bars" aria-label="${p} of 5 skill sections practised">${skills.map(s=>`<i title="${h(s)}" class="${get('domain:'+d.id+':done:'+(s==='sentences'?'sentences-v14':s),false)===true?'on':''}"></i>`).join('')}</div><small>${p?'Continue this domain':'Start this domain'} →</small></a>`}).join('');}
 $('#insightsLevel').value=l;$('#insightsLevel').onchange=e=>{l=level(e.target.value);draw()};draw();
}
