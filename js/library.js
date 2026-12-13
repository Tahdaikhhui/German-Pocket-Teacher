import {hasOnSiteClip,speakOnSite,stopGerman} from './voice-v182.js';
import {hasStudyClip} from './study-audio.js';
import {domain} from './topics.js';
import {typeGerman,wordOrder} from './production.js';
import {$,$$,h,icon,norm,level,levels,activeLevel,get,set,read,params,data,pill,empty,sectionHead,nfmt,lessonURL,courseURL,localList,localDay,logEvent,shuffle,message,bindQuestions,linkGermanWords,dictionaryForms,dictionaryRank} from './core.js';
const dest=$('#app');
const dayMs=86400000;
const germanText=x=>x.audioText||x.de;
function wordAudio(text,lang){
 if(!hasOnSiteClip(text,lang))return '';
 const language=lang==='de'?'German':'English';
 const control=(label,pace)=>'<button type="button" class="listen" data-word-audio="'+h(text)+'" data-word-lang="'+lang+'" data-word-pace="'+pace+'">'+icon('volume',16)+' '+label+'</button>';
 return '<span class="actions" role="group" aria-label="'+language+' audio">'+
  (hasStudyClip(text,lang)?control(language+' · Normal','normal')+control(language+' · Slow','slow'):control('Hear '+language,''))+
  '<span class="fine" role="status" data-word-status></span></span>';
}
function playWordAudio(e){
 const btn=e.target.closest('[data-word-audio]');if(!btn)return;
 const out=btn.parentElement.querySelector('[data-word-status]');
 speakOnSite(btn.dataset.wordAudio,btn.dataset.wordLang,{slow:btn.dataset.wordPace?btn.dataset.wordPace==='slow':get('slow',false),onStatus:msg=>out.textContent=msg});
}
function exampleAudio(x){
 const phrase=String(x.de||'');
 const linked=phrase.trim().split(/\s+/).length>4?linkGermanWords(phrase):'<a class="german-term" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(phrase)+'">'+h(phrase)+'</a>';
 return '<div class="pair"><div><strong lang="de">'+linked+'</strong><div class="muted">'+h(x.en)+'</div></div><div class="actions">'+wordAudio(phrase,'de')+wordAudio(x.en,'en')+'</div></div>';
}
export function nextRecall(old,rating,now=Date.now(),day=localDay(new Date(now))){
 const box=Math.max(0,Math.min(4,Number(old.box)||0));
 if(!['again','hard','good','easy'].includes(rating))throw Error('Unknown recall rating');
 if(rating==='again')return {box:1,due:now+600000,last:day,misses:(old.misses||0)+1,missed:true};
 if(rating==='hard')return {box:Math.max(1,box),due:now+dayMs,last:day,misses:old.misses||0,missed:false};
 const eligible=old.last!==day&&!(old.due>now);const next=eligible?Math.min(4,box+(rating==='easy'?2:1)):Math.max(1,box);
 const due=old.due>now&&!old.missed?old.due:now+[0,1,3,7,21][next]*dayMs;
 return {box:next,due,last:day,misses:old.misses||0,missed:false};
}
function rateRecall(id,rating){const result=nextRecall(record(id),rating);if(set('review:'+id,result))logEvent('card:'+id)}
export async function materials(){
 const [lex,ref,meta]=await Promise.all([data('lexicon.v2'),data('reference.v2'),data('catalog.v2')]);
 if(!get('migrated-items',false)){
  const remap=id=>lex.aliases?.[id]||ref.aliases?.[id]||id;
  let ok=true;
  for(const raw of localList('gpt-bookmarks')){const id=remap(raw);if(id&&get('save:'+id)===null)ok=set('save:'+id,true)&&ok}
  const oldSchedule=read('gpt-sr-v1',{})||{};
  for(const [raw,v] of Object.entries(oldSchedule)){if(!v||!Number.isFinite(v.due)||!Number.isFinite(v.reps))continue;const id=remap(raw);if(id&&get('review:'+id)===null)ok=set('review:'+id,{box:Math.min(3,Math.max(1,v.reps)),due:v.due*dayMs,last:'',misses:0,missed:v.reps===0})&&ok}
  for(const raw of localList('gpt-known')){const id=remap(raw);if(id&&get('review:'+id)===null)ok=set('review:'+id,{box:1,due:0,last:'',misses:0,missed:false})&&ok}
  if(ok)set('migrated-items',true)
 }
 return {lex,ref,meta}
}
export function record(id){const s=get('review:'+id,{})||{};return {box:Math.max(0,Math.min(4,Number(s.box)||0)),due:Number(s.due)||0,last:s.last||'',misses:Number(s.misses)||0,missed:s.missed===true}}
export const stages=['New','Learning','Reviewing','Reviewing','Mastered'];
export function grade(id,pass,now=Date.now()){
 const old=record(id),day=localDay(new Date(now));
 const box=pass?(old.last===day||old.due>now?Math.max(old.box,1):Math.min(4,old.box+1)):1;
 const interval=pass?[0,1,3,7,21][box]*dayMs:10*60*1000;
 set('review:'+id,{box,due:pass&&old.due>now&&!old.missed?old.due:now+interval,last:day,misses:old.misses+(pass?0:1),missed:!pass});logEvent('card:'+id)
}
function card(x,ref,meta){
 const sent=x.kind==='sentence',state=record(x.id),saved=get('save:'+x.id,false);
 const gr=ref.grammar.find(g=>g.id===x.grammarId),lesson=meta.units.find(u=>u.id===x.lessonId);
 const bits=[x.pos,x.gender,x.plural?'Plural: '+x.plural:'',x.separability,x.ipa].filter(Boolean);
 const forms=typeof x.forms==='object'&&x.forms?Object.entries(x.forms).map(([k,v])=>h(k)+' · <span lang="de">'+h(v)+'</span>').join('<br>'):h(x.forms);
 return '<article class="entry" id="entry-'+h(x.id)+'"><div class="boxhead"><span class="fine">'+pill(x.level)+' '+h(x.kind||'word')+(x.provenance?.rank?' · Frequency band · #'+nfmt(x.provenance.rank):'')+'</span><button class="iconbtn save" aria-pressed="'+saved+'" data-save="'+h(x.id)+'" aria-label="Save '+h(x.de)+'">'+icon('bookmark',17)+'</button></div><h2 lang="de"><button type="button" class="word-toggle" data-open-entry="'+h(x.id)+'" aria-expanded="false" aria-controls="details-'+h(x.id)+'">'+h(x.de)+' <span aria-hidden="true">⌄</span></button></h2><p>'+h(x.en)+'</p><p class="fine">'+h(x.topic)+'</p><p class="v20-library-status"><b>'+h(stages[state.box])+'</b> · '+h(x.kind==='sentence'?'Practice sentence':x.edition===31?'Example and usage checked · independent review pending':x.status==='published'?'Editorially screened · independent review pending':'Candidate entry · review pending')+'</p><div class="actions">'+wordAudio(germanText(x),'de')+wordAudio(x.en,'en')+'<a class="button tiny" href="/German-Pocket-Teacher/practice/?card='+encodeURIComponent(x.id)+'">Practise</a></div><details id="details-'+h(x.id)+'" class="word-more"><summary>Usage and notes</summary>'+(bits.length?'<p>'+h(bits.join(' · '))+'</p>':'')+(forms?'<p>'+forms+'</p>':'')+(x.example?'<div>'+exampleAudio(x.example)+'</div>':'<p class="fine">A contextual example is not yet available.</p>')+(x.provenance?'<p class="fine">Source: '+h(typeof x.provenance==='string'?(x.id.startsWith('glossary-')?'Academy lesson glossary':'Academy editorial material'):x.provenance.source||'Editorial source')+'</p>':'')+(x.provenance?.reference&&x.id.startsWith('render1814-')?'<p><a href="/German-Pocket-Teacher/library/?page='+encodeURIComponent(x.provenance.page)+'">Original scan · PDF page '+h(x.provenance.page)+'</a></p>':'')+(x.usage?'<p>'+h(x.usage)+'</p>':'')+(x.sharedTerms?.length?'<p class="fine">Study the same example with</p><div class="chips">'+x.sharedTerms.map(term=>'<a lang="de" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(term)+'">'+h(term)+'</a>').join('')+'</div>':'')+(x.related?.length?'<p class="fine">Related words</p><div class="chips">'+x.related.map(term=>'<a href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(term)+'">'+h(term)+'</a>').join('')+'</div>':'')+(x.mistake?'<p>Watch for '+h(x.mistake)+'</p>':'')+(x.collocations?.length?'<p>Often used with '+h([x.collocations].flat().join(', '))+'</p>':'')+'<div class="chips">'+(gr?'<a href="/German-Pocket-Teacher/grammar/?level='+gr.level+'#'+h(gr.id)+'">'+h(gr.title)+'</a>':'')+(levels.includes(x.level)?'<a href="'+(lesson?lessonURL(lesson.id):courseURL(x.level))+'">'+h(lesson?lesson.title:x.level+' lessons')+'</a>':'')+'</div><p class="fine">'+h(stages[state.box])+(state.due?' · Next review '+h(new Date(state.due).toLocaleDateString()):'')+'</p><label class="field">Personal note<textarea data-note="'+h(x.id)+'" maxlength="1400">'+h(get('note:'+x.id,''))+'</textarea></label></details></article>'
}
export async function library(){
 const {lex,ref,meta}=await materials(),rows=[...lex.entries,...ref.sentences.map(x=>({...x,kind:'sentence'}))];
 const modes=['All entries','Words','Phrases','Sentences'];
 const searchIndex=new Map(rows.map(x=>[x.id,dictionaryForms(x)]));
 let mode=modes.includes(params.get('type'))?params.get('type'):'All entries',page=0,current=[];
 const l=params.get('level');
 const studyBands=[...levels,'Unclassified']; const bandCounts=Object.fromEntries(studyBands.map(l=>[l,lex.entries.filter(x=>x.level===l).length]));
 const bandLabels={A1:'Everyday essentials',A2:'Daily independence',B1:'Work & practical life',B2:'Advanced communication',Unclassified:'Academic & specialist'};
 const pathCards='<section class="vocab-paths" aria-label="Vocabulary learning paths"><div class="vocab-path-heading"><div><p class="eyebrow">Choose your study path</p><h2>Build vocabulary step by step</h2></div><a class="button tiny" href="/German-Pocket-Teacher/pre-a1/">Start from zero</a></div><div class="vocab-path-grid">'+studyBands.map(b=>'<button type="button" class="vocab-path" data-band="'+h(b)+'" aria-pressed="false"><span class="vocab-band">'+h(b==="Unclassified"?"Specialist":b)+'</span><strong>'+h(bandLabels[b])+'</strong><span class="fine">'+nfmt(bandCounts[b])+' entries</span></button>').join('')+'</div><div class="actions"><a class="button tiny" href="/German-Pocket-Teacher/notebook/">My notebook</a><a class="button tiny" href="/German-Pocket-Teacher/practice/">Review studio</a></div></section>';
 const html=sectionHead('Language library','German vocabulary & expressions','Look up words in either language, hear available recordings and build your own review collection.')+'<details class="paths"><summary>Vocabulary paths and sources</summary>'+pathCards+'<p class="fine">'+nfmt(lex.entries.length)+' local German–English vocabulary records · '+nfmt(ref.sentences.length)+' separate practice sentences. Study bands are provisional, not CEFR certification. Independent linguistic review pending. <a href="/German-Pocket-Teacher/lexical-attribution/">Attribution & reuse</a>.</p></details><div class="block"><div class="seg">'+modes.map(m=>'<button data-mode="'+m+'" aria-pressed="'+(m===mode)+'">'+m+'</button>').join('')+'</div><div class="toolbar sectiongap"><label class="wide">Search German or English<input id="search" type="search" placeholder="e.g. Bahnhof, railway, travel"></label><label>Search in<select id="direction"><option value="both">Both languages</option><option value="de">German</option><option value="en">English</option></select></label><label>Level<select id="lv"><option value="">All levels</option>'+[...levels,'Unclassified'].map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><details><summary>More filters</summary><div class="toolbar"><label>Domain<select id="domain"><option value="">All domains</option></select></label><label>Topic<select id="topic"></select></label><label>Word type<select id="v20pos"><option value="">All types</option></select></label><label>Noun gender<select id="nounGender"><option value="">Any gender</option><option value="masculine">Masculine (der)</option><option value="feminine">Feminine (die)</option><option value="neuter">Neuter (das)</option></select></label><label>Editorial state<select id="v20review"><option value="">All states</option><option value="published">Screened</option><option value="draft">Candidate / draft</option></select></label><label>Sort<select id="vocabSort"><option value="default">Study order</option><option value="de">German A–Z</option><option value="en">English A–Z</option></select></label><label>Collection<select id="collection"><option value="">Everything</option><option>Saved</option><option>Due now</option><option>Mastered</option><option>Missed</option></select></label></div></details><div class="actions sectiongap"><button id="vocabReset" type="button" class="tiny">Reset filters</button></div></div><div class="sectionline"><span role="status" id="found" class="fine"></span><button id="random" class="tiny">Practise a random card</button></div><div id="cards" class="entry-grid"></div><div class="pag"><button id="prev">Previous</button><span id="pages"></span><button id="next">Next</button></div>';
 const frame=document.createElement('template');frame.innerHTML=html;
 const intro=dest.querySelector('.pagehead');
 if(intro&&intro.textContent===frame.content.firstElementChild.textContent){
  frame.content.firstElementChild.remove();while(intro.nextSibling)intro.nextSibling.remove();
  dest.append(frame.content)
 }else dest.replaceChildren(frame.content)
 $('#v20pos').insertAdjacentHTML('beforeend',[...new Set(rows.map(x=>x.pos).filter(Boolean))].sort().map(x=>'<option value="'+h(x)+'">'+h(x)+'</option>').join(''));$('#lv').value=[...levels,'Unclassified'].includes(l)?l:'';$('#search').value=params.get('q')||'';$('#collection').value=params.get('saved')==='1'?'Saved':'';
 const domains=[...new Set(rows.map(x=>domain(x.topic)))].sort();
 $('#domain').insertAdjacentHTML('beforeend',domains.map(t=>'<option>'+h(t)+'</option>').join(''));
 const byMode=x=>mode==='All entries'?true:mode==='Words'?x.kind==='word':mode==='Sentences'?x.kind==='sentence':['phrase','collocation','expression'].includes(x.kind);
 function topics(){const old=$('#topic').value,available=[...new Set(rows.filter(x=>byMode(x)&&(!$('#domain').value||domain(x.topic)===$('#domain').value)&&(!$('#lv').value||x.level===$('#lv').value)).map(x=>x.topic))].sort();$('#topic').innerHTML='<option value="">All topics</option>'+available.map(t=>'<option>'+h(t)+'</option>').join('');if(available.includes(old))$('#topic').value=old}
 function list(){
  const q=norm($('#search').value),lv=$('#lv').value,topic=$('#topic').value,coll=$('#collection').value,dir=$('#direction').value,gender=$('#nounGender').value;
  const rank=x=>dictionaryRank(searchIndex.get(x.id),q,dir);
  current=rows.filter(x=>(!$('#v20pos').value||x.pos===$('#v20pos').value)&&(!$('#v20review').value||x.status===$('#v20review').value)&&byMode(x)&&(!lv||x.level===lv)&&(!topic||x.topic===topic)&&(!$('#domain').value||domain(x.topic)===$('#domain').value)&&(!gender||x.gender===gender)&&(!q||Number.isFinite(rank(x)))&&(!coll||(coll==='Saved'?get('save:'+x.id):coll==='Mastered'?record(x.id).box===4:coll==='Due now'?record(x.id).box>0&&record(x.id).due<=Date.now():record(x.id).missed)));
  const sort=$('#vocabSort').value;if(sort==='de'||sort==='en')current.sort((a,b)=>String(a[sort]).localeCompare(String(b[sort]),sort==='de'?'de':'en'));else if(q)current.sort((a,b)=>rank(a)-rank(b));$$('[data-band]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.band===lv)));const pages=Math.max(1,Math.ceil(current.length/12));page=Math.min(pages-1,Math.max(0,page));$('#found').textContent=nfmt(current.length)+' matching '+(mode==='Sentences'?'sentences':'entries')+ (current.length?' · Showing '+(page*12+1)+'–'+Math.min(page*12+12,current.length):'');$('#cards').innerHTML=current.slice(page*12,page*12+12).map(x=>card(x,ref,meta)).join('')||empty('No exact match in this library','Try a shorter word, a dictionary base form, or a different level. Some words in example passages are not yet in the local lexical dataset.');$('#prev').disabled=page===0;$('#next').disabled=page>=pages-1;$('#pages').textContent='Page '+(page+1)+' of '+pages;$('#random').disabled=!current.length
 }
 for(const b of $$('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;$$('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x===b));topics();page=0;list()};
 $('#domain').onchange=$('#lv').onchange=()=>{topics();page=0;list()};for(const id of ['topic','collection','search','direction','nounGender','v20pos','v20review','vocabSort'])$('#'+id).oninput=()=>{page=0;list()};
 for(const b of $$('[data-band]'))b.onclick=()=>{const old=$('#lv').value;$('#lv').value=old===b.dataset.band?'':b.dataset.band;$('#domain').value='';$('#search').value='';$('#topic').value='';topics();page=0;list()};
 $('#vocabReset').onclick=()=>{for(const id of ['search','lv','domain','topic','v20pos','nounGender','v20review','collection'])$('#'+id).value='';$('#direction').value='both';$('#vocabSort').value='default';mode='All entries';$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));topics();page=0;list()};
 $('#cards').addEventListener('toggle',e=>{const a=e.target.closest('.entry')?.querySelector('[data-open-entry]');if(a&&e.target.matches('.word-more'))a.setAttribute('aria-expanded',String(e.target.open))},true)
 $('#cards').onclick=e=>{
  playWordAudio(e);
  const open=e.target.closest('[data-open-entry]');
  if(open){const detail=document.getElementById('details-'+open.dataset.openEntry);if(detail){detail.open=!detail.open;open.setAttribute('aria-expanded',String(detail.open))}return}
  const b=e.target.closest('[data-save]');if(!b)return;const id=b.dataset.save,val=!get('save:'+id,false);
  if(!set('save:'+id,val))return;b.setAttribute('aria-pressed',String(val));message(val?'Saved to your collection.':'Bookmark removed.');if($('#collection').value==='Saved')list()
 };
 $('#cards').oninput=e=>{if(e.target.dataset.note)set('note:'+e.target.dataset.note,e.target.value)};
 const turn=(n)=>{page+=n;list();$('#found').setAttribute('tabindex','-1');$('#found').focus()};
 $('#prev').onclick=()=>turn(-1);$('#next').onclick=()=>turn(1);
 $('#random').onclick=()=>{if(current.length)location.href='/German-Pocket-Teacher/practice/?card='+encodeURIComponent(current[Math.floor(Math.random()*current.length)].id)};
 topics();list()
}
export async function practice(){
 const {lex,ref}=await materials();const all=[...lex.entries,...ref.sentences.map(x=>({...x,kind:'sentence'}))];
 const target=all.find(x=>x.id===params.get('card')),lv=target?.level||level(params.get('level')||activeLevel());
 dest.innerHTML=sectionHead('Memory and recall','Review studio','Start with a short round. Correct recall on separate due dates moves a card from learning to reviewing to mastered.')+'<div class="block toolbar"><label>Level<select id="rl">'+[...levels,'Unclassified'].map(l=>'<option>'+l+'</option>').join('')+'</select></label><label>Deck<select id="deck"><option value="daily">Due + new</option><option value="due">Due now</option><option value="saved">Saved items</option><option value="missed">Missed items</option></select></label><label>Exercise<select id="task"><option value="flash">German → English flashcards</option><option value="reverse">English → German flashcards</option><option value="meaning">Meaning quiz</option><option value="listen">Listening quiz</option><option value="type">Type German</option><option value="order">Sentence order</option></select></label><button id="start" class="primary">Start round</button></div><div id="session"></div><div class="chips sectiongap"><a href="/German-Pocket-Teacher/workshop/">Conversation and challenge room</a><a href="/German-Pocket-Teacher/grammar/">Grammar lab</a><a href="/German-Pocket-Teacher/exams/">Four-skill exams</a></div><p class="fine progress-note">Recall ratings schedule review: Again in ten minutes, Hard in one day, Good advances a stage, Easy may advance two. Ratings and quiz results are stored on this device. Review stages are study indicators, not proficiency certification.</p>';
 $('#rl').value=lv;let pack=[],idx=0,score=0,skipped=0,mode='flash';
 $('#session').addEventListener('click',playWordAudio);
 function intro(){stopGerman();const lv=$('#rl').value,items=all.filter(x=>x.level===lv),states=items.map(x=>record(x.id));$('#session').innerHTML='<div class="paper metrics">'+[[states.filter(x=>x.box&&x.due<=Date.now()).length,'Due now'],[states.filter(x=>x.missed).length,'Missed'],[states.filter(x=>x.box===4).length,'Mastered']].map(([n,s])=>'<div class="metric"><strong>'+n+'</strong><span>'+s+'</span></div>').join('')+'</div>'}
 function next(){stopGerman();idx++;show()}
 function show(){
  const item=pack[idx],panel=$('#session');if(!item){panel.innerHTML='<div class="flash"><p class="eyebrow">Round complete</p><h2>'+score+' of '+(pack.length-skipped)+' recalled</h2>'+(skipped?'<p>'+skipped+' skipped without a grade.</p>':'')+'<p>Revisit missed items or come back for your next scheduled review.</p><a href="/German-Pocket-Teacher/library/?level='+$('#rl').value+'">Explore this level’s word bank</a></div>';return}
  const count='<p class="eyebrow">'+item.level+' · Card '+(idx+1)+' of '+pack.length+'</p>';
  panel.innerHTML='<div class="flash">'+count+'<h2 lang="'+(['listen','type','order','reverse'].includes(mode)?'en':'de')+'">'+(mode==='listen'?'Listen to the German':mode==='type'||mode==='order'||mode==='reverse'?h(item.en):h(item.de))+'</h2>'+
   (mode==='listen'?'<div class="actions"><button type="button" id="reviewPlay">'+icon('volume',16)+' Play prompt</button><button type="button" id="reviewSkip">Skip without grading</button></div><p class="fine" role="status" id="reviewAudioState">Play the recording to unlock the choices.</p>':
   mode==='type'||mode==='order'||mode==='reverse'?wordAudio(item.en,'en'):wordAudio(germanText(item),'de'))+'<div id="answer" class="sectiongap"></div></div>';
  if(mode==='flash'||mode==='reverse'){
   const reverse=mode==='reverse';$('#answer').innerHTML='<p>'+(reverse?'Recall the German word or expression.':'Recall the English meaning.')+'</p><button id="reveal" class="primary">Reveal answer</button>';
   $('#reveal').onclick=()=>{$('#answer').innerHTML='<h3 lang="'+(reverse?'de':'en')+'">'+h(reverse?item.de:item.en)+'</h3>'+(reverse?wordAudio(germanText(item),'de'):wordAudio(item.en,'en'))+(item.example?exampleAudio(item.example):'')+'<div class="actions reviewgrade"><button id="again">Again</button><button id="hard">Hard</button><button id="got" class="primary">Good</button><button id="easy">Easy</button></div><p class="fine">Rate your own recall honestly.</p>';for(const [id,rating] of [['again','again'],['hard','hard'],['got','good'],['easy','easy']])$('#'+id).onclick=()=>{rateRecall(item.id,rating);if(rating!=='again')score++;next()};$('#again').focus()};return
  }
  if(mode==='type'||mode==='order'){
   const exercise=mode==='type'?typeGerman:wordOrder;
   exercise($('#answer'),item,pass=>{grade(item.id,pass);if(pass)score++;const b=document.createElement('button');b.className='primary sectiongap';b.textContent=idx===pack.length-1?'See result':'Next card';$('#answer').append(b);b.onclick=next;b.focus()});return
  }
  const mountChoices=()=>{
  const distractors=shuffle([...new Set(lex.entries.filter(x=>x.level===item.level&&x.id!==item.id&&norm(x.en)!==norm(item.en)).map(x=>x.en))]).slice(0,3);
  const opts=shuffle([item.en,...distractors]);bindQuestions($('#answer'),[{prompt:'Choose the English meaning.',options:opts,correct:opts.indexOf(item.en),feedback:item.de+' · '+item.en}],{},(i,j)=>{const pass=opts[j]===item.en;grade(item.id,pass);if(pass)score++;const b=document.createElement('button');b.textContent=idx===pack.length-1?'See result':'Next card';b.className='primary';$('#answer').append(b);if(mode==='listen'){const skip=$('#reviewSkip');if(skip)skip.disabled=true}b.onclick=next;b.focus()});
  };
  if(mode!=='listen'){mountChoices();return}
  const play=$('#reviewPlay'),skip=$('#reviewSkip'),status=$('#reviewAudioState');
  let heard=false;
  play.onclick=()=>speakOnSite(germanText(item),'de',{slow:get('slow',false),
   onStatus:(msg,phase)=>{if(status.isConnected)status.textContent=['error','unavailable'].includes(phase)?'This prompt could not play. Retry or skip without grading.':msg;},
   onDone:ok=>{if(ok&&!heard&&status.isConnected){heard=true;mountChoices();status.textContent='Choose the English meaning.'}}
  });
  skip.onclick=()=>{skipped++;next()};
 }
 function begin(one=null){
  stopGerman();mode=$('#task').value;const l=$('#rl').value,d=$('#deck').value;let list=all.filter(x=>x.level===l);
  if(mode==='order')list=list.filter(x=>x.kind==='sentence'&&x.de.split(/\s+/).length>=3&&x.de.split(/\s+/).length<=17);
  if(one)list=[one];else if(d==='daily'){const words=mode==='order'?list:lex.entries.filter(x=>x.level===l);list=[...shuffle(list.filter(x=>{const s=record(x.id);return s.box&&s.due<=Date.now()})),...shuffle(words.filter(x=>!record(x.id).box))]}
  else list=shuffle(list.filter(x=>d==='saved'?get('save:'+x.id):d==='missed'?record(x.id).missed:record(x.id).box&&record(x.id).due<=Date.now()));
  if(mode==='listen'&&list.length){
   const available=list.filter(x=>hasOnSiteClip(germanText(x),'de'));
   if(!available.length){
    $('#session').innerHTML=empty('No audio in this deck yet','You can still review these cards as text flashcards.')+'<button type="button" id="reviewUseText">Start text flashcards</button>';
    $('#reviewUseText').onclick=()=>{$('#task').value='flash';begin(one)};return;
   }
   list=available;
  }
  pack=list.slice(0,5);idx=0;score=0;skipped=0;if(!pack.length){$('#session').innerHTML=empty('This deck is empty','Choose Due + new to start a round, or save a card in the word bank.','/German-Pocket-Teacher/library/','Open word bank');return}show()
 }
 $('#start').onclick=()=>begin();$('#rl').onchange=intro;$('#deck').onchange=intro;$('#task').onchange=intro;if(target)begin(target);else intro()
}
