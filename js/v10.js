import {earTraining,linesOf} from './ear-training.js';
import {logEvent,listenEnglish,$,h,data,params,level,levels,activeLevel,get,set,sectionHead,listen,speech,shuffle,message,icon,linkGermanWords} from './core.js';
import {mountRecorder} from './recorder-v15.js';
const root=$('#app');
const audioCard=(text,label)=>'<div class="v15-inline-audio"><small>'+h(label)+' · German audio</small>'+listen(text,'Play German voice')+'</div>';
let recorderCleanup=[];

const grammarNote='';
const state={level:level(params.get('level')||activeLevel()),search:'',topic:'All',page:0,open:null};
const next=(page)=>'/German-Pocket-Teacher/'+page+'/?level='+state.level;
const tabs=(path)=>'<nav class="leveltabs" aria-label="Select your learning level">'+levels.map(l=>'<a '+(l===state.level?'aria-current="page" ':'')+'href="/German-Pocket-Teacher/'+path+'/?level='+l+'">'+l+'</a>').join('')+'</nav>';
const filterBar=(topics)=>'<div class="paper v10-filter"><label>Search materials<input id="v10Query" type="search" autocomplete="off" placeholder="Search topic, title, German or English…"></label><label>Topic<select id="v10Topic"><option>All</option>'+topics.map(x=>'<option>'+h(x)+'</option>').join('')+'</select></label></div>';
const linkTabs=(l)=>'<nav class="v10-quicklinks" aria-label="Skill libraries">'+[
 ['Reading','reading'],['Listening','listening'],['Writing','writing'],['Speaking','speaking'],['Four-skills','skills'],['Sentence patterns','patterns'],['Grammar Gym','gym'],['Domains · 500 sentences each','domains']
 ].map(([title,path])=>'<a href="/German-Pocket-Teacher/'+path+'/?level='+l+'">'+title+'</a>').join('')+'</nav>';
const countLabel=(shown,total,start)=>`Showing ${shown?start+1:0}–${start+shown} of ${total} matching activities`;
function pages(total,shown,start){const n=Math.max(1,Math.ceil(total/8));return '<div class="v10-pagination"><span aria-live="polite">'+countLabel(shown,total,start)+'</span><div><button id="v10Prev" '+(state.page===0?'disabled':'')+'>Previous</button><span>Page '+(state.page+1)+' of '+n+'</span><button id="v10Next" '+(state.page+1>=n?'disabled':'')+'>Next</button></div></div>'}
function filterItems(rows){const q=state.search.toLocaleLowerCase('de');return rows.filter(x=>(state.topic==='All'||x.topic===state.topic)&&(!q||[x.title,x.topic,x.de,x.en,x.prompt].some(v=>String(v||'').toLocaleLowerCase('de').includes(q))))}
function setupFilters(rows,draw){$('#v10Query').value=state.search;$('#v10Topic').value=state.topic;$('#v10Query').oninput=e=>{state.search=e.target.value;state.page=0;draw(rows)};$('#v10Topic').onchange=e=>{state.topic=e.target.value;state.page=0;draw(rows)}}
function pageBtns(rows,draw){$('#v10Prev')?.addEventListener('click',()=>{state.page=Math.max(0,state.page-1);draw(rows);$('#v10Results').scrollIntoView({block:'start',behavior:'auto'})});$('#v10Next')?.addEventListener('click',()=>{state.page++;draw(rows);$('#v10Results').scrollIntoView({block:'start',behavior:'auto'})})}

function attachNextItem(rows,draw){
 const region=$('#v10Results');
 region.onclick=e=>{
  const button=e.target.closest('[data-next-item]');if(!button||!region.contains(button))return;
  const filtered=filterItems(rows),at=filtered.findIndex(x=>x.id===button.dataset.nextItem);
  if(at<0)return;
  const target=filtered[(at+1)%filtered.length];if(!target)return;
  state.page=Math.floor(((at+1)%filtered.length)/8);draw(rows);
  const el=$('[data-id="'+target.id+'"]');if(el){el.open=true;el.scrollIntoView({block:'start',behavior:'auto'});el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}
 };
}
function answerItem(q,index,prefix){
 const options=shuffle(q.options);
 return '<fieldset class="question v10-question" data-quiz="'+index+'"><legend>'+h(q.q)+'</legend><p class="fine">Choose an option and check your answer.</p><div class="choices">'+options.map(o=>'<button type="button" data-answer="'+h(o)+'" aria-pressed="false">'+h(o)+'</button>').join('')+'</div><div class="actions answer-actions"><button type="button" class="primary tiny" data-submit-answer disabled>Check answer</button></div><p class="feedback" role="status" aria-live="polite"></p></fieldset>'
}
function bindAnswers(container,questions,key,passage){
 const retry=document.createElement('button');
 retry.type='button';retry.className='repeat-check';retry.textContent='Try these questions again';
 retry.hidden=true;
 container.append(retry);
 retry.onclick=()=>{
   // A practice retry is local to the open card. A fresh checked answer
   // supersedes the old one. Do not erase a saved attempt on an accidental tap.
   container.querySelectorAll('[data-quiz]').forEach(box=>{
    delete box.dataset.selected;
    box.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=false;b.classList.remove('right','wrong','selected-answer');b.setAttribute('aria-pressed','false')});
    const check=box.querySelector('[data-submit-answer]');check.disabled=true;check.textContent='Check answer';
    box.querySelector('.feedback').textContent='';
    box.querySelectorAll('.hear-evidence,.evidence31').forEach(n=>n.remove());
   });
   retry.hidden=true;container.querySelector('[data-answer]')?.focus()
 };

 const apply=(box,q,answer)=>{
  box.querySelectorAll('[data-answer]').forEach(b=>{const chosen=b.dataset.answer===answer;b.disabled=true;b.setAttribute('aria-pressed',String(chosen));b.classList.toggle('right',b.dataset.answer===q.answer);b.classList.toggle('wrong',chosen&&answer!==q.answer)});
  const check=box.querySelector('[data-submit-answer]');check.disabled=true;check.textContent='Answer checked';
  box.querySelector('.feedback').textContent=(answer===q.answer?'Correct. ':'Not quite. Model answer: '+q.answer+'. ')+(q.explanation||'');
   retry.hidden=false;
   if(passage&&Number.isInteger(q.evidence)){
    const line=linesOf(passage)[q.evidence];
    if(line){
     const b=document.createElement('button');b.type='button';b.className='hear-evidence';
     b.textContent='Replay the clue';b.onclick=()=>speech(line,{slow:true});
     if(key.startsWith('r10-')||key.endsWith('-r')){
       const proof=document.createElement('div'); proof.className='evidence31';
       for(const n of [q.also,q.evidence].filter(Number.isInteger).sort((a,b)=>a-b)){
         const sentence=linesOf(passage)[n];
         const quote=document.createElement('blockquote');quote.lang='de';quote.textContent=sentence; proof.append(quote);
         const replay=b.cloneNode(true);replay.onclick=()=>speech(sentence,{slow:true});proof.append(replay)
       }
       box.append(proof);
       if(key==='r10-a1-01')transfer(proof)
     }else box.append(b)
    }
   }
 };
 container.querySelectorAll('[data-quiz]').forEach(box=>{
  const i=Number(box.dataset.quiz),answer=get('answer-v10:'+key+':'+i,null),q=questions[i];
  const blind = params.get('retry')==='1' && params.get('item')===key;
  if(!blind && q&&typeof answer==='string'&&q.options.includes(answer))apply(box,q,answer)
 });
 container.addEventListener('click',e=>{
  const option=e.target.closest('[data-answer]');
  if(option&&container.contains(option)&&!option.disabled){
   const box=option.closest('[data-quiz]');box.dataset.selected=option.dataset.answer;
   box.querySelectorAll('[data-answer]').forEach(b=>{const chosen=b===option;b.setAttribute('aria-pressed',String(chosen));b.classList.toggle('selected-answer',chosen)});
   box.querySelector('[data-submit-answer]').disabled=false;box.querySelector('.feedback').textContent='Answer selected. Press Check answer to submit.';return
  }
  const check=e.target.closest('[data-submit-answer]');
  if(!check||check.disabled||!container.contains(check))return;
  const box=check.closest('[data-quiz]'),i=Number(box.dataset.quiz),q=questions[i],answer=box.dataset.selected;
  if(!q||!q.options.includes(answer))return;
  if(!set('answer-v10:'+key+':'+i,answer)){box.querySelector('.feedback').textContent='Could not save this answer. Check browser storage permissions.';return}
  set('lesson:'+key+':'+i,answer===q.answer);logEvent('check:'+key+':'+i);apply(box,q,answer)
 })
}
function transfer(proof){
 const de='Ich heiße Jonas und komme aus der Schweiz.';
 const next=document.createElement('div'); next.className='fresh31';
 next.innerHTML='<h4>Try a new introduction</h4><p lang="de">'+de+'</p>'+listen(de,'Listen to Jonas')+'<p>Where does Jonas come from?</p><div class="actions">'+shuffle(['Austria','Spain','Switzerland']).map(x=>'<button type="button" data-country="'+x+'">'+x+'</button>').join('')+'</div><p role="status"></p>';
 next.onclick=e=>{
   const country=e.target.closest('[data-country]')?.dataset.country;if(!country)return;
   const correct=country==='Switzerland';
   next.querySelector('[role=status]').textContent=correct?'Correct. Die Schweiz takes an article. After aus we use the dative, so it becomes aus der Schweiz.':'Look at the country after aus. '+(country==='Spain'?'Spain is Spanien, the country in Mia’s introduction.':'Austria is Österreich.')+' Try again.';
   if(correct){logEvent('transfer:jonas');next.querySelectorAll('[data-country]').forEach(x=>x.disabled=true)}
 };proof.append(next)
}
function saveStatus(el,x,label){
 const done=get('lesson:v10:'+x.id,false)===true,button=el.querySelector('[data-complete]'),state=el.querySelector('.v10-save-status');
 if(done){button.textContent='Completed ✓';state.textContent='Completed and saved on this device.'}
 button.onclick=()=>{
  if(label==='Reading'||label==='Listening'){
   const attempted=x.questions.filter((q,i)=>q.options.includes(get('answer-v10:'+x.id+':'+i,null))).length;
   if(attempted<x.questions.length){state.textContent='Please check all '+x.questions.length+' comprehension questions first ('+attempted+' checked).';state.focus();return}
  }
  if(label==='Writing'&&!el.querySelector('textarea').value.trim()){
   state.textContent='Write a response first. Your draft will be saved on this device.';el.querySelector('textarea').focus();return
  }
  if(set('lesson:v10:'+x.id,true)){logEvent('practice:'+x.id);button.textContent='Completed ✓';state.textContent=label+' completed and saved on this device.'}
  else state.textContent='Progress could not be saved. Please check browser storage.';
 }
}
function labelBadge(x){return '<span class="pill">'+h(x.level)+'</span> <span class="fine">'+h(x.topic)+'</span>'}
const head=(eyebrow,title,description)=>sectionHead(eyebrow,title,description)+tabs(eyebrow==='PATTERN PRACTICE'?'patterns':eyebrow==='READING STUDIO'?'reading':eyebrow==='LISTENING STUDIO'?'listening':eyebrow==='WRITING ACADEMY'?'writing':'speaking')+linkTabs(state.level);
function openSkill(all,draw){
 const at=all.findIndex(x=>x.id===params.get('item'));
 if(at>=0)state.page=Math.floor(at/8);
 draw(all);
 if(at>=0){const node=document.getElementById('v10Results').querySelector('[data-id="'+all[at].id+'"]');if(node){node.open=true;node.scrollIntoView({block:'start'})}}
}
function readingDetails(x){return '<div class="v10-copy reading-content"><p lang="de">'+linkGermanWords(x.de)+'</p></div><div class="actions">'+listen(x.de,'Read aloud','normal')+listen(x.de,'Slow','slow')+'</div>'+'<details><summary>Show complete English translation</summary><p>'+h(x.en)+'</p></details><div class="v10-questions"><h3>Comprehension</h3>'+x.questions.map((q,i)=>answerItem(q,i,x.id)).join('')+'</div><button class="v10-done" data-complete="'+h(x.id)+'">Mark reading complete</button><p class="v10-save-status fine" tabindex="-1" role="status"></p><button type="button" class="primary" data-next-item="'+h(x.id)+'">Continue → Next activity</button>'}
function readingList(items){const result=filterItems(items);const start=state.page*8;const chunk=result.slice(start,start+8);if(start>=result.length&&state.page>0){state.page=0;return readingList(items)}$('#v10Results').innerHTML=(chunk.length?chunk.map(x=>'<details class="paper v10-study" data-id="'+h(x.id)+'"><summary>'+labelBadge(x)+'<span class="v10-title">'+h(x.title)+'</span><span class="fine">Reading, English translation & comprehension</span></summary><div class="v10-body">'+readingDetails(x)+'</div></details>').join(''):'<div class="empty"><p>No matching readings. Change your search or topic.</p></div>')+pages(result.length,chunk.length,start);pageBtns(items,readingList);attachNextItem(items,readingList);for(const x of chunk){const el=$('[data-id="'+x.id+'"]');bindAnswers(el.querySelector('.v10-questions'),x.questions,x.id,x.de);earTraining(el.querySelector('.v10-body'),x.id,linesOf(x.de).map(de=>({de})));
 const ear=el.querySelector('.ear');if(ear)el.querySelector('.v10-questions').before(ear);
 saveStatus(el,x,'Reading')}}
export async function reading(){const source=await data('reading-v10');const all=source.items.filter(x=>x.level===state.level);root.innerHTML=head('READING STUDIO','Read German with understanding','Original A1–B2 passages with full English translations, comprehension questions and pronunciation playback.')+filterBar([...new Set(all.map(x=>x.topic))].sort())+'<div id="v10Results"></div>'+grammarNote;setupFilters(all,readingList);openSkill(all,readingList)}
function listeningDetails(x){return '<div class="listen-board">'+icon('headphones',32)+'<p>Listen for the details in the questions below. You can replay each clue after checking your answer.</p><div class="actions"><button class="primary v10-play" data-play="'+h(x.id)+'">'+icon('volume',16)+' Play German message</button><button class="v10-play" data-slow="'+h(x.id)+'">Play slowly</button></div><p class="fine">Generated German audio · No microphone needed.</p><p class="fine" role="status" data-study-playback-status></p></div><div class="v10-questions">'+x.questions.map((q,i)=>answerItem(q,i,x.id)).join('')+'</div><details><summary>Reveal German transcript and full English meaning</summary><p lang="de">'+linkGermanWords(x.de)+'</p><p class="muted">'+h(x.en)+'</p><div class="actions">'+listenEnglish(x.en,'Hear English meaning')+'</div></details><button class="v10-done" data-complete="'+h(x.id)+'">Mark listening complete</button><p class="v10-save-status fine" tabindex="-1" role="status"></p><button type="button" class="primary" data-next-item="'+h(x.id)+'">Continue → Next activity</button>'}
function listeningList(items){const result=filterItems(items);const start=state.page*8;const chunk=result.slice(start,start+8);if(start>=result.length&&state.page>0){state.page=0;return listeningList(items)}$('#v10Results').innerHTML=(chunk.length?chunk.map(x=>'<details class="paper v10-study" data-id="'+h(x.id)+'"><summary>'+labelBadge(x)+'<span class="v10-title">'+h(x.title)+'</span><span class="fine">Listen first · questions · transcript</span></summary><div class="v10-body">'+listeningDetails(x)+'</div></details>').join(''):'<div class="empty">No matching listening tasks.</div>')+pages(result.length,chunk.length,start);pageBtns(items,listeningList);attachNextItem(items,listeningList);for(const x of chunk){const el=$('[data-id="'+x.id+'"]');bindAnswers(el.querySelector('.v10-questions'),x.questions,x.id,x.de);const output=el.querySelector('[data-study-playback-status]');el.querySelector('[data-play]').onclick=()=>speech(x.de,{output,slow:false});el.querySelector('[data-slow]').onclick=()=>speech(x.de,{slow:true,output});earTraining(el.querySelector('.v10-body'),x.id,linesOf(x.de).map(de=>({de})));
 const ear=el.querySelector('.ear');if(ear)el.querySelector('.v10-questions').after(ear);
 saveStatus(el,x,'Listening');}}
export async function listening(){
 const source = await data('listening-v10');
 const all = source.items.filter(x=>x.level===state.level);
 const requested = params.get('coach') === '1';
 let invite = '';
 try {
   const view = await import('./listening-coach.js?v=1');
   if(requested) {
     await view.coach(root, all, state.level);
     return;
   }
   invite = view.invitation(all, state.level);
 } catch {
   // The original Studio and saved answers are still useful if the
   // optional practice bundle fails to load on a weak connection.
   if(requested) invite = '<p role="alert">Listening Coach could not load. You can still practise in the Studio. <a href="' + next('listening') + '&amp;coach=1">Retry Coach</a></p>';
 }
 root.innerHTML = head('LISTENING STUDIO','Build listening confidence','Listen to meaningful German messages. Try listening and answering before opening the written transcript and English meaning.')
   + invite + filterBar([...new Set(all.map(x=>x.topic))].sort()) + '<div id="v10Results"></div>' + grammarNote;
 setupFilters(all,listeningList);
 openSkill(all,listeningList);
}
function writingDetails(x){return '<p>'+h(x.prompt)+'</p><label class="field">Your German draft<textarea class="v10-draft" maxlength="14000" spellcheck="true" placeholder="Write your answer in German…"></textarea></label><p class="fine">Autosaved locally as you write. No automatic grading is claimed.</p><details><summary>View a sample structure, German model and English meaning</summary><p lang="de">'+linkGermanWords(x.modelDe)+'</p><p class="muted">'+h(x.modelEn)+'</p>'+audioCard(x.modelDe,'Hear German writing model')+'<p class="fine">This is a short model of useful language, not a complete answer to every prompt.</p></details><h3>Self-review checklist</h3><ul>'+x.checklist.map(q=>'<li><label><input type="checkbox"> '+h(q)+'</label></li>').join('')+'</ul><button class="v10-done" data-complete="'+h(x.id)+'">Save as practised</button><p class="v10-save-status fine" tabindex="-1" role="status"></p><button type="button" class="primary" data-next-item="'+h(x.id)+'">Continue → Next activity</button>'}
function writingList(items){const result=filterItems(items);const start=state.page*8;const chunk=result.slice(start,start+8);if(start>=result.length&&state.page>0){state.page=0;return writingList(items)}$('#v10Results').innerHTML=(chunk.length?chunk.map(x=>'<details class="paper v10-study" data-id="'+h(x.id)+'"><summary>'+labelBadge(x)+'<span class="v10-title">'+h(x.title)+'</span><span class="fine">Guided writing · model · self-review</span></summary><div class="v10-body">'+writingDetails(x)+'</div></details>').join(''):'<div class="empty">No matching writing tasks.</div>')+pages(result.length,chunk.length,start);pageBtns(items,writingList);attachNextItem(items,writingList);for(const x of chunk){const el=$('[data-id="'+x.id+'"]'),t=el.querySelector('textarea');t.value=get('draft:'+x.id,'');t.addEventListener('input',()=>{const ok=set('draft:'+x.id,t.value);el.querySelector('.v10-save-status').textContent=ok?'Draft autosaved in this browser.':'Draft could not be saved: check browser storage.'});saveStatus(el,x,'Writing');}}
export async function writing(){const source=await data('writing-v10');const all=source.items.filter(x=>x.level===state.level);root.innerHTML=head('WRITING ACADEMY','Write more natural German','Practical prompts, helpful German models, English translations and private browser-saved drafts at every level.')+filterBar([...new Set(all.map(x=>x.topic))].sort())+'<div id="v10Results"></div>'+grammarNote;setupFilters(all,writingList);openSkill(all,writingList)}
function speakingList(items){recorderCleanup.forEach(fn=>fn());recorderCleanup=[];const result=filterItems(items);const start=state.page*8;const chunk=result.slice(start,start+8);if(start>=result.length&&state.page>0){state.page=0;return speakingList(items)}$('#v10Results').innerHTML=(chunk.length?chunk.map(x=>'<details class="paper v10-study" data-id="'+h(x.id)+'"><summary>'+labelBadge(x)+'<span class="v10-title">'+h(x.title)+'</span><span class="fine">Speaking task · German phrase · English meaning</span></summary><div class="v10-body"><p>'+h(x.prompt)+'</p><div class="callout"><p lang="de">'+linkGermanWords(x.helpDe)+'</p><p class="muted">'+h(x.helpEn)+'</p></div>'+listen(x.helpDe,'Listen to phrases','normal')+listen(x.helpDe,'Slow','slow')+'<div class="v15-speaking-recorder" data-voice-record="'+h(x.id)+'"></div><p class="fine">Optional recording and listening self-review; no automated pronunciation score is claimed.</p><button data-complete="'+h(x.id)+'">I practised this speaking task</button><p class="v10-save-status fine" tabindex="-1" role="status"></p><button type="button" class="primary" data-next-item="'+h(x.id)+'">Continue → Next activity</button></div></details>').join(''):'<div class="empty">No matching speaking tasks.</div>')+pages(result.length,chunk.length,start);pageBtns(items,speakingList);attachNextItem(items,speakingList);for(const x of chunk){const el=$('[data-id="'+x.id+'"]');saveStatus(el,x,'Speaking');const slot=el.querySelector('[data-voice-record]');if(slot)recorderCleanup.push(mountRecorder(slot,x.id));}}
export async function speaking(){const source=await data('speaking-v10');const all=source.items.filter(x=>x.level===state.level);root.innerHTML=head('SPEAKING STUDIO','Practise speaking step by step','Scenarios, pronunciation models and structured practice tasks from short introductions to balanced arguments.')+filterBar([...new Set(all.map(x=>x.topic))].sort())+'<div id="v10Results"></div>'+grammarNote;setupFilters(all,speakingList);openSkill(all,speakingList)}
function patternList(items){const result=filterItems(items);const start=state.page*24;const chunk=result.slice(start,start+24);if(start>=result.length&&state.page>0){state.page=0;return patternList(items)}const max=Math.max(1,Math.ceil(result.length/24));$('#v10Results').innerHTML=(chunk.length?'':'<div class="empty">No matching sentence patterns. Try a different search.</div>')+'<div class="entry-grid">'+chunk.map(x=>'<article class="entry paper"><span class="pill">'+h(x.level)+'</span> <span class="fine">'+h(x.pattern)+'</span><h3 lang="de">'+linkGermanWords(x.de)+'</h3><p>'+h(x.en)+'</p><div class="actions">'+listen(x.de,'Hear German')+'<button type="button" data-save="'+h(x.id)+'">'+(get('save:'+x.id,false)?'Saved ✓':'Bookmark')+'</button></div><p class="fine">Auto-generated pattern · linguistic review pending</p></article>').join('')+'</div><div class="v10-pagination"><span>'+countLabel(chunk.length,result.length,start)+'</span><div><button id="v10Prev" '+(state.page===0?'disabled':'')+'>Previous</button> Page '+(state.page+1)+' / '+max+' <button id="v10Next" '+(state.page+1>=max?'disabled':'')+'>Next</button></div></div>';$('#v10Prev').onclick=()=>{state.page--;patternList(items);$('#v10Results').scrollIntoView()};$('#v10Next').onclick=()=>{state.page++;patternList(items);$('#v10Results').scrollIntoView()};}
export async function patterns(){const all=(await data('patterns-v10')).items.filter(x=>x.level===state.level);root.innerHTML=head('PATTERN PRACTICE','Sentence-building patterns','4,552 older German–English pattern exercises are restored here as a separate optional practice bank. These combinations are not unique words and require linguistic review.')+filterBar([...new Set(all.map(x=>x.topic))].sort())+'<div id="v10Results"></div>'+grammarNote;setupFilters(all,patternList);$('#v10Results').addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(!b)return;const id=b.dataset.save,v=!get('save:'+id,false);set('save:'+id,v);b.textContent=v?'Saved ✓':'Bookmark'});patternList(all)}
