import {$,$$,get,set,h,icon,level,activeLevel,levels,params,localDay,bindQuestions,
  lessonURL,linkGermanWords} from "./core.js";
import {speakOnSite,hasOnSiteClip,stopGerman} from "./voice-v182.js";
import {typeGerman,wordOrder} from "./production.js";
import {landscape} from "./card-art.js?v=1";
// An unsuccessful module fetch is cached by URL for this document. Retry
// once with a fresh URL before creating a round or touching its history.
const {available,alternatives,gap,german,select,wordPool}=await import("./card-pool.js?v=1")
  .catch(()=>import("./card-pool.js?v=1&retry=1"));
export {wordPool};
import {ratings,goal,roundKey,reviewKey,markKey,state,missed,seen,due,today,
  intervalText,markReview,undoReview,snapshot,resume} from "./card-state.js?v=1";

const base="/German-Pocket-Teacher/";
const names={daily:"Due + new",due:"Due now",saved:"Saved cards",missed:"Missed cards",lesson:"Lesson words"};
const modes={flash:"German → English",reverse:"English → German",gap:"Missing word",type:"Type German",listen:"Listening quiz",meaning:"Meaning quiz",order:"Sentence order"};
const kinds={all:"Words and sentences",sentence:"Sentences",vocabulary:"Vocabulary"};
const labels=["Again","Hard","Good","Easy"];
const choose=(options,key)=>Object.entries(options).map(([value,title])=>
  `<option value="${h(value)}" ${value===key?"selected":""}>${h(title)}</option>`).join("");
const sizes=[3,5,10,18];
const arrow=`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>`;
const undoIcon=`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12"/></svg>`;
const enter=(node)=>{node.tabIndex=-1;node.focus({preventScroll:true});};

export function studio({entries,groups=new Map(),schedule,topic=false}) {
  const app=$("#app");
  const pool=new Map(entries.map(x=>[x.id,x]));
  const single=pool.get(params.get("card"));
  const lessonId=params.get("lesson"), lesson=groups.get(lessonId);
  const source=topic?"topics":"words";
  const self=base+(topic?"review/":"practice/");
  const filters=topic?["flash","reverse"]:Object.keys(modes);
  const decks=Object.keys(names).filter(d=>d!=="lesson"||lesson);
  const query=params.get("deck");
  const l=params.get("level");
  const selected=single?.level||lessonId?.match(/^[AB][12]/)?.[0]||
    (l==="all"||!l&&["due","missed","saved"].includes(query)?"all":level(l||activeLevel()));
  const validLevels=[...levels,"all"];
  const preferences={
    level:selected,deck:lesson?"lesson":decks.includes(query)?query:"daily",
    task:filters.includes(params.get("task"))?params.get("task"):topic?"reverse":"flash",
    kind:topic&&Object.hasOwn(kinds,params.get("kind"))?params.get("kind"):"all",size:sizes.includes(+params.get("size"))?+params.get("size"):topic?18:goal()
  };
  let shortcuts=get("atlas:cards:shortcuts",true);
  const remember=!single && !lesson;
  const session=lesson?"lesson:"+lessonId:source;
  const key=roundKey(session);
  const presets=remember?get("atlas:cards:settings:"+source,{}):{};
  let options={...preferences};
  const clean=v=>({
    level:validLevels.includes(v.level)?v.level:preferences.level,
    deck:decks.includes(v.deck)?v.deck:preferences.deck,
    task:filters.includes(v.task)?v.task:preferences.task,
    kind:topic&&Object.hasOwn(kinds,v.kind)?v.kind:"all",
    size:sizes.includes(v.size)?v.size:preferences.size
  });
  const explicit=single||lesson||l||query||params.has("task");
  if(!explicit)options=clean({...preferences,...presets,size:presets.size||preferences.size});
  const states=new Map(),marks=new Set();
  let ids=[],results=[],last=null,shown=false,ungraded=false,stats,emptyNext,warning="";
  let startSnapshot,sessionSnapshot,active,visibleTask,finished=false;
  const keyFor=id=>reviewKey(topic,id);
  const getState=x=>state(topic,x.id);
  const pick=()=>pool.get(ids[results.length]);
  const isFlash=()=>["flash","reverse"].includes(visibleTask);
  const isEnd=()=>ids.length && results.length===ids.length;
  const left=()=>ids.length-results.length;
  function readLocal(){
    states.clear();marks.clear();
    // Only read records that actually exist, even in the 18,360-card bank.
    try {
      const review="pocket2:"+keyFor(""),mark="pocket2:"+markKey(topic,"");
      for(const k of Object.keys(localStorage)){
        if(k.startsWith(review)){
          const id=k.slice(review.length);
          if(pool.has(id))states.set(id,state(topic,id));
        }else if(k.startsWith(mark)){
          const id=k.slice(mark.length);
          if(pool.has(id)&&get(k.slice(8))===true)marks.add(id);
        }
      }
    }catch{/* The deck is still readable without storage. */}
  }
  function preset(){
    if(!remember)return;
    const {level,task,kind,size}=options;
    set("atlas:cards:settings:"+source,{level,task,kind,size:!topic&&size===goal()?null:size});
  }
  function persist(){
    if(single||ungraded||!ids.length)return;
    if(snapshot(key)!==sessionSnapshot){
      warning="A different round is open in another tab. Only the card ratings are saved here.";
      return;
    }
    if(set(key,{day:localDay(),at:Date.now(),ids,results,options}))sessionSnapshot=snapshot(key);
    else warning="This round cannot be resumed. Check browser storage before leaving.";
  }
  function loadRound(){
    readLocal();
    sessionSnapshot=snapshot(key);
    const value=resume(session), saved=value&&clean(value.options||{});
    const suitable=(id,i)=>{
      const card=pool.get(id);
      if(!card || lesson&&!lesson.ids.includes(id) || !available(card,saved.task))return false;
      if(i<value.results.length)return true;
      if(saved.deck==="saved")return marks.has(id);
      if(saved.deck==="due")return due(states.get(id)||{});
      if(saved.deck==="missed")return missed(states.get(id)||{});
      return true;
    };
    if(!single&&!params.has("fresh")&&value && (!explicit||
        (!l||l===saved.level)&&(!query||query===saved.deck)&&(!params.has("size")||saved.size===preferences.size)&&(!params.has("kind")||saved.kind===preferences.kind)&&(!params.has("task")||preferences.task===saved.task)) &&
        value.ids.every(suitable)){
      ids=value.ids;results=value.results;options=saved;
      return draw();
    }
    begin(false);
  }
  function begin(move=true,useSingle=!!single){
    stopGerman();readLocal();
    shown=false;ungraded=false;last=null;finished=false;warning="";results=[];
    const selected=select(pool,options,states,marks,lesson);
    const list=useSingle?(available(single,options.task)?[single]:[]):selected.items;
    const count=options.deck==="lesson"?list.length:options.size;
    emptyNext=selected.next;
    ids=list.slice(0,count).map(x=>x.id);
    sessionSnapshot=snapshot(key);
    if(ids.length && !single && !isEnd())persist();
    if(params.has("fresh"))history.replaceState(null,"",self);
    draw(move);
  }
  const tabs=`<nav class="fc-tabs" aria-label="Flashcard collection">
    <a ${topic?"":'aria-current="page"'} href="${base}practice/">${icon("cards",17)} Word bank</a>
    <a ${topic?'aria-current="page"':""} href="${base}review/">${icon("compass",17)} Topics</a></nav>`;
  app.innerHTML=`<div class="fc-studio">
    <div class="fc-title"><h1>Flashcards</h1>${tabs}</div>
    <div class="fc-layout"><section class="fc-work" aria-label="Study round">
      <div class="fc-bar"><button type="button" id="fc-options" aria-haspopup="dialog"></button><span id="fc-position"></span></div>
      <div id="fc-meter"></div>
      <div id="session" ${topic?'class="topic-session"':""}></div>
      <p id="fc-warning" role="alert"></p><div class="fc-after"></div>
    </section>
    <aside id="fc-aside" aria-label="Study tools"></aside></div>
    <dialog id="fc-settings" aria-labelledby="fc-settings-title"></dialog>
  </div>`;
  const work=$("#session"),aside=$("#fc-aside"),settings=$("#fc-settings");
  const button=$("#fc-options");
  function showSettings(){
    stopGerman();
    const lv=topic?"atlasLevel":"rl";
    const choices=Object.fromEntries(filters.map(k=>[k,modes[k]]));
    settings.innerHTML=`<form id="fc-form">
      <div class="fc-row"><h2 id="fc-settings-title">Set up your round</h2>
        <button class="iconbtn fc-close" type="button" aria-label="Close settings">×</button></div>
      <div class="fc-selects">
      <label>Level<select id="${lv}" name="level">${choose({all:"All levels",...Object.fromEntries(levels.map(k=>[k,k]))},options.level)}</select></label>
      <label>Cards per round<select name="size" id="fc-size">${choose(Object.fromEntries(sizes.map(n=>[n,String(n)])),String(options.size))}</select></label>
      <label>Deck<select name="deck" id="deck">${choose(Object.fromEntries(decks.map(k=>[k,names[k]])),options.deck)}</select></label>
      ${topic?`<label>Card type<select name="kind" id="atlasKind">${choose(kinds,options.kind)}</select></label>`:""}
      <label class="fc-wide">${topic?"Recall direction":"Exercise"}<select name="task" id="${topic?"atlasDirection":"task"}">${choose(choices,options.task)}</select></label>
      </div>
      <label class="fc-hotkey"><input type="checkbox" id="fc-hotkey" ${shortcuts?"checked":""}> Use keyboard shortcuts for flashcards</label>
      <p class="fine" id="fc-preview" role="status"></p>
      <button class="primary" id="start" type="submit">Start round ${arrow}</button>
      <p class="fine">Starting a round keeps all saved ratings. Use the close button to stay on this card.</p>
    </form>`;
    const form=$("#fc-form");
    $("#fc-hotkey").onchange=e=>{
      shortcuts=e.target.checked;
      set("atlas:cards:shortcuts",shortcuts);
      side();
    };
    const read=()=>clean({level:form.elements.level.value,deck:form.elements.deck.value,
      size:Number(form.elements.size.value),kind:form.elements.kind?.value,task:form.elements.task.value});
    form.onchange=()=>{
      const v=read();
      form.elements.level.disabled=form.elements.size.disabled=v.deck==="lesson";
      const n=select(pool,v,states,marks,lesson).items.length;
      $("#fc-preview").textContent=n?`${v.deck==="lesson"?n:Math.min(v.size,n)} in this round. Due cards come first.`:"No matching cards. Try a different deck, level or exercise.";
      $("#start").disabled=!n;
    };
    form.onchange();
    $(".fc-close",form).onclick=()=>settings.close();
    form.onsubmit=e=>{
      e.preventDefault();
      options=read();
      settings.close();
      if(single || lesson && options.deck!=="lesson"){
        const url=new URL(self,location.origin);
        for(const [k,v] of Object.entries(options))url.searchParams.set(k,v);
        url.searchParams.set("fresh","1");
        location.assign(url.href);
        return;
      }
      if(!lesson)history.replaceState(null,"",self);
      preset();begin(true,false);
    };
    settings.showModal();
  }
  button.onclick=showSettings;
  settings.onclick=e=>{if(e.target===settings)settings.close();};
  let previousGoal=goal();
  function changedGoal(){
    const target=goal();
    if(!topic && options.size===previousGoal)options.size=target;
    previousGoal=target;side();
  }
  document.addEventListener("word-bookmark",e=>{
    readLocal();side();
    if(active?.id===e.detail.id)$("#fc-mark")?.setAttribute("aria-pressed",String(e.detail.value));
  });
  function counts(){
    const t=Date.now();
    let ready=0,miss=0,mastered=0;
    for (const s of states.values()) {
      if(due(s,t))ready++;
      if(missed(s))miss++;
      if(s.box===4)mastered++;
    }
    return {ready,miss,mastered};
  }
  function side(){
    const n=today(),target=goal(),pct=Math.min(100,Math.round(n/target*100));
    stats=counts();
    const quick=(d,g,name,total)=>`<a href="${self}?deck=${d}&level=all" class="fc-quick">${icon(g,18)}<span>${name}</span><b>${total}</b>${arrow}</a>`;
    aside.innerHTML=`<section class="fc-goal">
      <div class="fc-ring" style="--pct:${pct}%"><span>${n>=target?icon("check",27):icon("cards",24)}</span></div>
      <div><h2>${n>=target?"Daily goal reached":"Daily goal"}</h2><p>${n} of ${target} cards today</p></div>
      <button class="iconbtn" id="fc-goal-edit" aria-label="Change daily goal" title="Change daily goal">${icon("settings",18)}</button>
      <div id="fc-goals" hidden>${[3,5,10].map(v=>`<button data-target="${v}" aria-pressed="${v===target}">${v} cards</button>`).join("")}</div>
    </section>
    <section class="fc-list"><div class="fc-row"><h2>${topic?"Topic decks":"My decks"}</h2><small>All levels</small></div>
      ${quick("due","clock","Due now",stats.ready)}
      ${quick("saved","bookmark","Saved",marks.size)}
      ${quick("missed","back","Missed",stats.miss)}
      <a href="${base}${topic?"domains/":"library/"}" class="fc-quick">${icon("search",18)}<span>${topic?"Browse topics":"Find a word"}</span>${arrow}</a>
    </section>
    <section class="fc-tips"><details><summary>How review works</summary>
      <p>Recall the answer before you reveal it. Choose Again if it didn’t come to mind, Hard if you struggled, Good for a correct answer or Easy for instant recall.</p>
      <p>Each button shows the time until your next review. Practising early won’t count as another day. Retrying misses at the end leaves their return dates intact.</p>
      <p>${topic?"Topic cards use the original topic schedule and count toward your daily goal.":stats.mastered+" word bank cards have reached the final review stage."} Study history stays in this browser. <a href="${base}resources/#backupPanel">Back up progress</a></p>
    </details>
    <div class="fc-keys" ${shortcuts?"":"hidden"}><div><kbd>Space</kbd> Reveal</div><div><kbd>${ungraded?"1–2":"1–4"}</kbd> Rate</div><div><kbd>U</kbd> Undo</div></div></section>`;
    $("#fc-goal-edit").onclick=()=>{
      const row=$("#fc-goals"); row.hidden=!row.hidden;
      $("#fc-goal-edit").setAttribute("aria-expanded",String(!row.hidden));
    };
    for(const b of $$("[data-target]",aside))b.onclick=()=>{
      if(set("goal",Number(b.dataset.target))){
        $("#goal").value=b.dataset.target;
        changedGoal();$("#fc-goal-edit").focus();
      }
    };
  }
function predict(x,rating,now=Date.now()){
    const old=getState(x);
    if(rating!=="again"&&missed(old)&&old.due>now)return old;
    if(topic&&rating!=="again"&&seen(old)&&old.due>now)return old;
    return schedule(old,rating,now);
  }
  function warn(text){
    warning=text;$("#fc-warning").textContent=text;
  }
  function resetAudio(){
    stopGerman();
    for(const b of $$("[data-fc-audio]",work))b.removeAttribute("data-playing");
  }
  function listen(text,lang,compact=false){
    if(!hasOnSiteClip(text,lang))return compact?"":'<span class="fine">Text only</span>';
    const name=lang==="de"?"German":"English";
    return `<div class="fc-sound"><button type="button" data-fc-audio="${h(text)}" data-lang="${lang}"
      title="Play ${name}" aria-label="Play ${name}">${icon("volume",compact?17:19)}${compact?"":" Listen"}</button>
      <button type="button" data-fc-audio="${h(text)}" data-lang="${lang}" data-slower
      title="Play ${name} slowly" aria-label="Play ${name} slowly">Slow</button></div>`;
  }
  work.addEventListener("click",e=>{
    const b=e.target.closest("[data-fc-audio]");
    if(!b)return;
    const wasPlaying=b.hasAttribute("data-playing");
    resetAudio();
    if(wasPlaying)return;
    speakOnSite(b.dataset.fcAudio,b.dataset.lang,{slow:b.hasAttribute("data-slower")||get("slow",false),
      onStatus:(msg,status)=>{
        if(!b.isConnected)return;
        b.toggleAttribute("data-playing",["playing","loading","paused"].includes(status));
        if(["unavailable","error"].includes(status))warn("Recording unavailable. Check your connection and tap to retry.");
        else if(warning.startsWith("Recording unavailable"))warn("");
      }});
  });
  function example(x){
    const note=get("note:"+x.id,"");
    const form=[x.plural?"Plural · "+x.plural:"",x.ipa,x.separability].filter(Boolean);
    const extra=x.example?.de;
    if(!extra&&!note&&!form.length&&!x.usage)return "";
    return `<details class="fc-context" ${extra?"open":""}>
      <summary>${extra?"In a sentence":"Word details"}</summary>
      ${extra?`<div class="fc-line"><div lang="de">${linkGermanWords(x.example.de)}</div>${listen(x.example.de,"de",true)}</div>
      <div class="fc-line"><div>${h(x.example.en)}</div>${listen(x.example.en,"en",true)}</div>`:""}
      ${form.length?`<p>${h(form.join(" · "))}</p>`:""}
      ${x.usage?`<p>${h(x.usage)}</p>`:""}
      ${note?`<p>Your note · ${h(note)}</p>`:""}
      </details>`;
  }
  function skip(){
    resetAudio();last=null;results.push("skip");persist();draw(true);
  }
  function submit(rating,done=false){
    const x=pick();
    if(!x || finished || !ratings.includes(rating))return;
    if(!ungraded){
      const next=predict(x,rating);
      const recorded=markReview(topic,x.id,startSnapshot,next);
      if(recorded.error){
        warn(recorded.error);
        if(done){
          const b=$("#fc-advance");b.disabled=false;b.textContent="Retry save";
          b.onclick=()=>submit(rating,true);
        }
        return;
      }
      warning=recorded.logged?"":"Rating saved. Today’s activity could not be updated.";
      states.set(x.id,next);
      last={...recorded,rating};
    }
    results.push(rating);
    persist();
    if(!done)return draw(true);
    finished=true;
    $("#fc-advance").onclick=()=>draw(true);
    $("#fc-advance").disabled=false;
    $("#fc-advance").innerHTML=(left()?"Next card":"See results")+" "+arrow;
    $("#fc-advance").focus();
    renderAfter();progress();side();warn(warning);
  }
  function undo(){
    if(!last || !results.length || ungraded)return;
    const ok=undoReview(last);
    if(!ok)return warn("Couldn’t undo this rating. The saved card may have changed in another tab.");
    results.pop();last=null;
    warning=ok==="partial"?"Rating undone. The activity count could not be updated.":"";
    readLocal();persist();draw(true);
  }
  function renderAfter(){
    let href=base+"library/",name="Word bank";
    const x=active;
    if(lesson){href=lessonURL(lessonId)+"#words";name="Back to lesson";}
    else if(topic && x){href=base+"domains/?level="+x.level+"&domain="+encodeURIComponent(x.domainId);name="Study in context";}
    else if(single){href=base+"library/?q="+encodeURIComponent(single.de);name="Find in word bank";}
    else if(x?.lessonId && /^[AB][12]-\d\d$/.test(x.lessonId)){href=lessonURL(x.lessonId);name="Related lesson";}
    const after=$(".fc-after",app);
    after.innerHTML=`<div>${last&&!ungraded?`<button type="button" id="fc-undo">${undoIcon} Undo</button>`:""}
      ${x&&!finished?`<button type="button" id="fc-skip">Skip</button>`:""}</div><a href="${h(href)}">${name} ${arrow}</a>`;
    if($("#fc-undo"))$("#fc-undo").onclick=undo;
    if($("#fc-skip"))$("#fc-skip").onclick=skip;
  }
  function progress(){
    const n=ids.length;
    const complete=results.length;
    const label=lesson?lesson.title:(options.level==="all"?"All":options.level)+" · "+(options.deck==="daily"?modes[options.task]:names[options.deck]);
    button.innerHTML=icon("settings",17)+" <span>"+h(ungraded?"Retry · no grades":label)+"</span> "+icon("down",14);
    button.setAttribute("aria-label","Round settings, "+button.textContent.trim());
    $("#fc-position").textContent=n?(isEnd()?"Done":Math.min(n,complete+(finished?0:1))+" / "+n):"";
    $("#fc-meter").innerHTML=n?`<div class="fc-progress" role="progressbar" aria-label="Round progress" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${complete}">${ids.map((_,i)=>`<i class="${results[i]||""}"></i>`).join("")}</div>`:"";
  }
  function focusCard(move){
    if(!move)return;
    const block=$(".fc-work");
    enter($(".fc-prompt, .fc-panel h2",work)||work);
    const top=block.getBoundingClientRect().top;
    if(top<0||top>window.innerHeight*.32)block.scrollIntoView({block:"start",behavior:"instant"});
  }
  function finish(){
    const retries=ids.filter((id,i)=>results[i]==="again");
    const skipped=results.filter(s=>s==="skip").length;
    const attempts=ids.length-skipped;
    const correct=attempts-retries.length;
    const title=ungraded?"Retry complete":!attempts?"Round skipped":isFlash()?"Round complete":"Quiz complete";
    const summary=ungraded?"The original review times are unchanged.":!attempts?"Your review times are unchanged.":
      isFlash()?`${correct} of ${attempts} remembered by your own rating.`:`${correct} of ${attempts} matched the answer key.`;
    const action=single||lesson?"Return to flashcards":"Next round";
    work.innerHTML=`<div class="fc-panel"><div class="fc-finish-icon">${icon(attempts?"check":"cards",29)}</div>
       <h2>${title}</h2><p>${summary}${skipped?" Skipped without grading · "+skipped:""}</p>
       ${!ungraded&&retries.length?`<p>Try the ${retries.length===1?"missed card":retries.length+" missed cards"} once more. Your scheduled review stays in place.</p>`:""}
       <div class="fc-end-buttons">
       ${retries.length?'<button class="primary" id="fc-retry">Retry misses · no grades</button>':""}
       <button class="${retries.length?"":"primary"}" id="${topic?"atlasRestart":"fc-next"}">${action} ${arrow}</button></div>
       <details><summary>Review this round</summary>${ids.map((id,i)=>{
         const item=pool.get(id),s=getState(item),r=results[i];
         const status=r==="skip"?"Skipped":ungraded?"Practice only":(isFlash()?labels[ratings.indexOf(r)]:r==="again"?"Try again":"Correct");
         return `<div class="fc-report"><div><b lang="de">${h(item.de)}</b><p>${h(item.en)}</p></div><small>${h(status)}${r!=="skip"&&seen(s)?" · "+intervalText(s.due):""}</small></div>`;
       }).join("")}</details></div>`;
    if($("#fc-retry"))$("#fc-retry").onclick=()=>{
      last=null;ungraded=true;ids=retries;results=[];warning="";draw(true);
    };
    $("#atlasRestart,#fc-next").onclick=()=>{
      if(single||lesson)location.assign(self);
      else begin(true,false);
    };
  }
  function emptyDeck(){
    const filtered=options.task==="listen"||options.task==="gap"||options.task==="order";
    const title=filtered?"No matching exercises":options.deck==="saved"?"Your saved deck is empty":
      options.deck==="missed"?"No misses here":options.deck==="due"?"All caught up":"No cards here yet";
    const msg=filtered?"Try these cards as text flashcards or choose another deck.":
      options.deck==="saved"?"Use the bookmark on a card to add it to this deck.":
      Number.isFinite(emptyNext)?"Your next review is in "+intervalText(emptyNext).toLowerCase()+".":"Try another deck or change your level.";
    work.innerHTML=`<div class="fc-panel"><h2>${title}</h2><p>${msg}</p>
      <div class="fc-end-buttons"><button class="primary" id="reviewUseText">${filtered?"Use text flashcards":"Due + new"}</button>
      <button id="fc-adjust">Change settings</button></div></div>`;
    $("#reviewUseText").onclick=()=>{
      options.task="flash";
      if(!filtered){options.deck="daily";options.kind="all";}
      if(remember)history.replaceState(null,"",self);
      begin();
    };
    $("#fc-adjust").onclick=showSettings;
  }
  function renderCard(x){
    const task=visibleTask,front=task==="flash"||task==="meaning";
    const isGap=task==="gap",isAudio=task==="listen";
    const prompt=isAudio?"Listen and choose":isGap?"Complete the sentence":front?x.de:x.en;
    const words=prompt.length>38?"long":prompt.length>16?"medium":"";
    const lang=front?"de":"en";
    const state=getState(x);
    const status=due(state)?"Due":seen(state)?"Review":"New";
    const promptAudio=front?german(x):x.en;
    const title=topic?x.domain:x.topic;
    const tip=isGap?"Type the missing German expression":isAudio?"Listen before choosing the meaning":task==="order"?"Build the German sentence":
      task==="type"?"Write it in German":front?"What does this mean?":"How do you say this in German?";
    work.innerHTML=`<article data-stage="${x.level}" class="fc-card ${isFlash()?"":"fc-quiz"}" aria-label="Flashcard">
      <div class="fc-cap"><div><b>${h(x.level)}</b><span>${h(title||x.kind)}</span></div>
        <button id="fc-mark" class="iconbtn" aria-label="Save card" aria-pressed="${marks.has(x.id)}" title="Save card">${icon("bookmark",21)}</button></div>
      <div class="fc-front">
        <p class="fc-tip">${tip}</p>
        <h2 class="fc-prompt ${words}" lang="${lang}" tabindex="-1">${h(prompt)}</h2>
        ${isAudio||isGap?"":listen(promptAudio,lang)}
      </div>${isFlash()?landscape(x.level):""}
      <div id="answer"></div>
      </article><div id="fc-action"></div><div id="fc-extra"></div>`;
    $("#fc-position").textContent=status+" · "+(results.length+1)+" / "+ids.length;
    const save=$("#fc-mark");
    save.onclick=()=>{
      const k=markKey(topic,x.id);
      const flag=!get(k,false);
      if(!set(k,flag))return warn("Could not change this bookmark. Check browser storage.");
      if(flag)marks.add(x.id);else marks.delete(x.id);
      save.setAttribute("aria-pressed",String(flag));save.title=flag?"Remove bookmark":"Save card";
      side();
    };
    if(isFlash()){
      $("#fc-action").innerHTML=`<button class="primary" id="${topic?"atlasReveal":"reveal"}">${icon("book",20)} Reveal answer</button>`;
      $("#reveal,#atlasReveal").onclick=()=>reveal(x);
    }else mountExercise(x);
  }
  function reveal(x){
    if(shown||pick()!==x)return;
    // Revealing the other side is still the same card. Let the learner
    // finish hearing the prompt. Navigation and new playback still cancel it.
    shown=true;
    const reverse=visibleTask==="reverse";
    const lang=reverse?"de":"en";
    const text=reverse?x.de:x.en;
    $(".fc-card").classList.add("fc-open");
    const now=Date.now();
    $("#answer").innerHTML=`<div class="fc-back" id="atlasSolution">
      <h3 lang="${lang}" tabindex="-1">${h(text)}</h3>
      ${listen(reverse?german(x):x.en,lang,true)}
      </div>`;
    const labelsForRetry=["Again","Got it"];
    $("#fc-action").innerHTML=`<p id="fc-question">${ungraded?"Practice only · no change to your schedule":"How well did you remember?"}</p>
      <div role="group" aria-labelledby="fc-question" class="fc-grade ${ungraded?"fc-two":""}">${
        (ungraded?["again","good"]:ratings).map((r,i)=>{
          const id={again:"again",hard:"hard",good:"got",easy:"easy"}[r];
          const time=intervalText(predict(x,r,now).due,now);
          return `<button type="button" id="${id}" data-grade="${r}">${ungraded?labelsForRetry[i]:labels[i]}${ungraded?"":`<small>${time}</small>`}</button>`;
        }).join("")}</div>`;
    for(const b of $$("[data-grade]",work))b.onclick=()=>{
      if(!b.isConnected||!shown||pick()!==x)return;
      submit(b.dataset.grade);
    };
    $("#fc-extra").innerHTML=example(x);
    enter($(".fc-back h3"));
    const bar=$(".fc-grade").getBoundingClientRect();
    if(bar.bottom>innerHeight-86) $(".fc-grade").scrollIntoView({block:"nearest",behavior:"instant"});
  }
  function mountExercise(x){
    const task=visibleTask,box=$("#answer");
    const done=ok=>{
      if(finished||pick()!==x)return;
      $("#fc-action").innerHTML='<button class="primary" id="fc-advance">Next card</button>';
      $("#fc-extra").innerHTML=example(x);
      submit(ok?"good":"again",true);
    };
    if(task==="type"||task==="order"||task==="gap"){
      (task==="order"?wordOrder:typeGerman)(box,x,done);
      if(task==="gap"){
        const [a,b]=gap(x);
        box.insertAdjacentHTML("afterbegin",`<p class="fc-cloze" lang="de">${h(a)}<b> […] </b>${h(b)}</p>
          <p>${h(x.example.en)}</p><details><summary>Show a clue</summary><p>${h(x.en)}</p></details>`);
      }
      if($("#typed"))$("#typed").lang="de";
      return;
    }
    const quiz=()=>{
      const opts=alternatives(x,entries);
      bindQuestions(box,[{prompt:"Choose the English meaning.",options:opts,correct:opts.indexOf(x.en),
        feedback:x.de+" · "+x.en}],{},(_,j)=>done(opts[j]===x.en));
    };
    if(task!=="listen")return quiz();
    const front=$(".fc-front");
    front.insertAdjacentHTML("beforeend",`<div class="fc-sound"><button id="reviewPlay">${icon("volume",18)} Play</button><button id="fc-slow">Slow</button></div><p class="fine" role="status" id="reviewAudioState">Play the recording to unlock the choices.</p>`);
    let heard=false;
    const status=$("#reviewAudioState");
    const play=slow=>speakOnSite(german(x),"de",{slow,
      onStatus:(msg,phase)=>{
        if(!status.isConnected)return;
        if(["error","unavailable"].includes(phase))status.textContent="Recording unavailable. Retry or skip without grading.";
        else if(phase==="loading")status.textContent=heard?"":"Listen before choosing the meaning.";
      },
      onDone:ok=>{
        if(ok&&!heard&&status.isConnected){
          heard=true;
          quiz();status.textContent="";
        }
      }});
    $("#reviewPlay").onclick=()=>play(get("slow",false));
    $("#fc-slow").onclick=()=>play(true);
  }
  function draw(move=false){
    resetAudio();finished=false;shown=false;
    active=pick();visibleTask=ungraded?(options.task==="flash"?"flash":"reverse"):options.task;
    startSnapshot=active&&snapshot(keyFor(active.id));
    progress();
    if(!ids.length)emptyDeck();
    else if(!active)finish();
    else renderCard(active);
    renderAfter();side();warn(warning);
    focusCard(move);
  }
  document.addEventListener("keydown",e=>{
    if(!shortcuts||!app.isConnected||e.repeat||e.isComposing||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||settings.open ||
       document.querySelector('dialog[open], [aria-modal="true"]:not([hidden]):not([hidden] *), .dropdown:not([hidden])')||
       e.target.closest('select,input,textarea,[contenteditable="true"],[role="dialog"]'))return;
    if(e.key.toLowerCase()==="u" && last){e.preventDefault();undo();return;}
    if(finished||!isFlash()||!pick())return;
    if(e.code==="Space"&&!shown&&!e.target.closest("a,button,summary")){
      e.preventDefault();reveal(pick());
    }else if(shown&&/^[1-4]$/.test(e.key)){
      const b=ungraded && e.key==="2" ? $("#got",work) :
        $("[data-grade='"+ratings[Number(e.key)-1]+"']",work);
      if(b){e.preventDefault();b.click();}
    }
  });
  $("#goal")?.addEventListener("change",changedGoal);
  window.addEventListener("storage",e=>{
    if(!e.key || e.key==="pocket2:"+keyFor(active?.id)){
      if(active)warn("This card changed in another tab. Reload to use the new rating.");
    }
    if(e.key?.startsWith("pocket2:")){
      readLocal();changedGoal();
      if(active&&$("#fc-mark"))$("#fc-mark").setAttribute("aria-pressed",String(marks.has(active.id)));
    }
  });
  window.addEventListener("pageshow",e=>{
    if(e.persisted){readLocal();side();}
  });
  loadRound();
}
