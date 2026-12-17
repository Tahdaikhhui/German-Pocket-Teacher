import {$,$$,h,icon} from "./core.js";
import {goal,today,totals,sessionLink} from "./card-state.js?v=1";

const base="/German-Pocket-Teacher/";
const more='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
const corners='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/></svg>';
const paths=[
  ["Flashcards","cards","practice/"],["Topic cards","compass","review/"],
  ["Four skills","layers","skills/"],["Scenarios","map","scenarios/"],
  ["Reading","book","reading/"],["Listening","volume","listening/"],
  ["Writing","pen","writing/"],["Speaking","sound","speaking/"],
  ["Grammar","book","grammar/"],["Study plan","goal","planner/"]
];

export function studyStrip(){
  const next=sessionLink(), {words,topics}=totals();
  const done=today(),target=goal();
  const url=next?.path || (words?"practice/?deck=due&level=all":topics?"review/?deck=due&level=all":"practice/");
  const count=words||topics;
  const lead=next?"Resume round":count?(words?"Review words":"Review topics"):"Flashcards";
  const tail=next?next.left+" left":count?count+" due":done>=target?"Goal reached":"Daily goal";
  return `<a class="study-strip" href="${base+url}">
    <span class="strip-ring" style="--portion:${Math.min(100,100*done/target)}%">${icon(done>=target?"check":"cards",21)}</span>
    <span><strong>${lead}</strong><small>${tail} · ${done} of ${target} cards today</small></span>${more}</a>`;
}

export function studySpace(page,main) {
  const trigger=$("#quick-practice");
  const sheet=document.createElement("dialog");
  sheet.className="practice-sheet";
  sheet.id="quick-practice-panel";
  sheet.setAttribute("aria-labelledby","practice-heading");
  document.body.append(sheet);
  trigger.onclick=()=>{
    sheet.innerHTML=`<div><div class="sheet-top"><h2 id="practice-heading">Practice</h2>
      <button class="iconbtn" type="button" aria-label="Close practice menu" autofocus>×</button></div>
      ${studyStrip()}
      <nav aria-label="Practice tools">${paths.map(([label,g,p])=>`<a href="${base+p}">${icon(g,19)}${label}</a>`).join("")}</nav></div>`;
    $("button",sheet).onclick=()=>sheet.close();
    sheet.showModal();
  };
  sheet.onclick=e=>{if(e.target===sheet)sheet.close();};
  window.addEventListener("pagehide",()=>sheet.close());
  const update=()=>{
    for(const link of $$("main .study-strip"))link.outerHTML=studyStrip();
  };
  $("#goal")?.addEventListener("change",update);
  window.addEventListener("storage",e=>{if(e.key?.startsWith("pocket2:"))update();});

  const trail=$(".trail");
  if(!trail || !["lessons","courses","pre-a1","sounds","numbers","grammar","library","practice","review",
    "skills","writing","listening","speaking","reading","workshop","academy","dictation","daily","domains",
    "mission","sentences","patterns","scenarios","gym","notebook","planner","frequency","mastery"].includes(page))return;
  trail.insertAdjacentHTML("beforeend",`<select id="study-jump" aria-label="Jump to a section" hidden></select>
    <button type="button" id="study-focus" aria-pressed="false" title="Hide site navigation">${corners} Focus</button>`);
  const button=$("#study-focus"),jump=$("#study-jump");
  function fill(){
    const headings=$$("h2",main).filter(el=>el.getClientRects().length && !el.closest('dialog, [aria-hidden="true"]')).slice(0,30);
    jump.hidden=headings.length<2 || ["practice","review","library"].includes(page);
    if(jump.hidden)return;
    jump.innerHTML='<option value="">Jump to…</option>'+headings.map((el,i)=>
      `<option value="${i}">${h(el.innerText.trim().split("\n")[0].slice(0,68))}</option>`).join("");
    jump.onchange=()=>{
      const dest=headings[jump.value];jump.value="";
      if(!dest?.isConnected)return fill();
      if(!dest.hasAttribute("tabindex"))dest.tabIndex=-1;
      dest.focus({preventScroll:true});
      dest.scrollIntoView({block:"start",behavior:"instant"});
    };
  }
  function toggle(){
    const on=document.body.classList.toggle("study-focus");
    button.setAttribute("aria-pressed",String(on));
    button.title=on?"Restore site navigation":"Hide site navigation";
    button.innerHTML=corners+(on?" Exit focus":" Focus");
    if(on)fill();
    else jump.hidden=true;
  }
  button.onclick=toggle;
  jump.addEventListener("pointerdown",fill);
  jump.addEventListener("focus",fill);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && document.body.classList.contains("study-focus") && !e.defaultPrevented &&
       !e.target.closest("input,select,textarea,[contenteditable]") &&
       !document.querySelector("dialog[open],.dropdown:not([hidden]),.player:not([hidden]),[aria-modal=true]:not([hidden]):not([hidden] *)")){
      toggle();
      if(!button.getClientRects().length)main.focus();
    }
  });
}
