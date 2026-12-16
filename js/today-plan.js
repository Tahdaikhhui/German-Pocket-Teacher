import { $, h, data, get, set, localDay, finished } from "./core.js";
import { recall } from "./recall.js?v=academy31";
import { recommend } from "./adaptive-plan.js?v=2";

const slots = ["lesson","recall","focus"];
const prefix = level => "atlas:route:v1:"+level+":";
const maxAge = 7;

// Count recent, manually confirmed practice once per skill per local day.
// Changing time budgets in the same day must not inflate the rotation.
function recentPractice(level, now) {
  const days = new Map(), scores = {};
  for (let i=1;i<=maxAge;i++) {
    const date=new Date(now);
    date.setDate(date.getDate()-i);
    days.set(localDay(date),new Set());
  }
  try {
    const head = "pocket2:"+prefix(level);
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(head)) continue;
      const group = days.get(key.slice(head.length,head.length+10));
      if (!group) continue;
      const steps = get(key.slice(8),{})?.steps;
      if (Array.isArray(steps)) for (const s of steps.slice(0,3))
        if (s?.done===true && typeof s.skill==="string" && /^[A-Za-z ]{1,24}$/.test(s.skill))
          group.add(s.skill);
    }
  } catch { /* Local storage can be disabled. */ }
  for (const group of days.values()) for (const skill of group)
    scores[skill] = (scores[skill] || 0) + 1;
  return scores;
}

export async function loadPractice(guided, foundation, lex) {
  const [ref, reading, listening, writing, speaking, scenarios] = await Promise.all([
    ...["reference.v2","reading-v10","listening-v10","writing-v10","speaking-v10"].map(data),
    data("scenarios")
  ]);
  return {guided,foundation,scenarios,lex:[...lex,...ref.sentences],grammar:ref.grammar,
    reading:reading.items,listening:listening.items,writing:writing.items,speaking:speaking.items};
}

export function today(plan, goalNumber, standard, materials, redraw) {
  const now = Date.now(), day = localDay(new Date(now)), l = plan.level;
  const key = prefix(l)+day+":"+plan.minutes+":"+goalNumber;
  const state = get(key,{}), previous = get("atlas:v20:check:"+day,{});
  const sig=[l,plan.goal,plan.minutes].join("|");
  const legacy = previous.sig===sig && Array.isArray(previous.ids) ? previous.ids : [];
  const {registry,options,recommended}=recommend({
    plan,standard,materials,read:get,finished,recall,now,recent:recentPractice(l,now)
  });
  const baseline = standard.map((s,i)=>{
    const same = i===0 && [...registry.values()].find(c=>c.skill==="Course"&&c.url===s.url);
    const card = same || {...s,id:"standard:"+i,skill:["Course","Recall","Focus"][i],
      reason:"From your regular study rotation."};
    registry.set(card.id,card);
    return card;
  });
  let rows=[];
  const saved=Array.isArray(state.steps) && state.steps.length===3 ? state.steps : [];
  for(let i=0;i<3;i++) {
    const old=saved[i], stored=registry.get(old?.id);
    const valid=stored && (i===0 ? stored.skill==="Course" : stored.skill!=="Course") &&
      !rows.some(r=>r.card.id===stored.id);
    const fallback = saved.length===0 && legacy.length ? baseline[i] : recommended[i];
    const card=valid ? stored : fallback;
    const done=valid ? old.done===true : !saved.length && legacy.includes(slots[i]);
    const opened=valid && old.opened===true;
    rows.push({card,done,opened});
  }
  const host=$("#v20Today"), swap=$("#planSkills"), notice=$("#planNotice");
  const openSlot = rows[2].done ? (rows[1].done ? -1 : 1) : 2;
  const completed=rows.filter(r=>r.done).length;
  const first=rows.findIndex(r=>!r.done);
  const next = first < 0 ? "All three steps marked done" : completed+" of 3 marked done";
  host.dataset.day=day;
  host.innerHTML=`<div class="ap-row"><h2>Today’s steps</h2><span class="ap-muted">${next}</span></div>
    <progress value="${completed}" max="3" aria-label="Self-reported plan completion"></progress>
    <div class="ap-steps">${rows.map(({card,done,opened},i)=>
      `<article class="ap-step ${done?"is-done":""}" data-step="${slots[i]}">
        <span class="ap-no" aria-hidden="true">${done?"✓":"0"+(i+1)}</span>
        <div><span class="ap-tag">${h(card.skill)} · ${standard[i].minutes} min</span>
          <h3>${h(card.title)}</h3>
          <p>${h(card.reason)}</p>
          <div class="ap-actions"><a class="button ${first===i?"primary":""}" data-start="${i}" href="${h(card.url)}"
            aria-label="${done?"Revisit":opened?"Resume":"Open"} ${h(card.title)}">${done?"Revisit":opened?"Resume":"Open"} →</a>
          <label><input type="checkbox" data-plan-step="${slots[i]}" ${done?"checked":""} aria-label="Mark ${h(card.title)} done">${done?"Done":"Mark done"}</label></div>
        </div>
      </article>`).join("")}</div>
    <p class="ap-muted">Return here to mark each step. Times are estimates. <a href="#planSkills">Choose a different skill</a></p>
    <div class="ap-actions"><button id="planRefresh" ${completed===3?"disabled":""}>Update unfinished steps</button>
    <button id="planStandard" ${completed===3?"disabled":""}>Use regular rotation</button></div>`;
  swap.innerHTML=`<h2>Choose a skill</h2>
    <p>${openSlot<0 ? "You’ve marked both practice steps done. You can still explore the activities." :
      "Choose a skill to replace step "+(openSlot+1)+". Completed steps stay in place."}</p>
    <div class="ap-grid">${options.map(card=>{
      const at=rows.findIndex(r=>r.card.skill===card.skill);
      return `<article>
        <h3>${h(card.skill)}</h3><p>${h(card.status)}</p>
        ${at>=0 ? `<span>${rows[at].done?"Done":"Step "+(at+1)}</span>` :
          openSlot<0 ? `<a href="${h(card.url)}" aria-label="Explore ${h(card.skill)}">Explore →</a>` :
          `<button data-pick="${h(card.id)}" aria-label="Choose ${h(card.skill)} for step ${openSlot+1}">Choose</button>`}
      </article>`;
    }).join("")}</div>
    <details><summary>How your plan adapts</summary>
      <p>We look at this level’s due reviews, past errors, unfinished work and activities you marked done in the last seven days. A new plan can help you revisit gaps, practise a skill you have used less or work towards your chosen goal.</p>
      <p>Writing and speaking suggestions use drafts or completion records. They carry no automatic quality grade. Your answers and exam results stay separate from this checklist.</p>
    </details>`;
  function save(nextRows, msg, focus, draw=true) {
    if(localDay()!==day) {
      redraw();
      notice.textContent="A new day has started. Your earlier checklist is saved separately.";
      return false;
    }
    const steps=nextRows.map(({card,done,opened})=>({id:card.id,skill:card.skill,done:!!done,opened:!!opened}));
    const ok=set(key,{steps});
    if(ok) rows=nextRows;
    if(draw) redraw();
    notice.textContent=ok?msg:"Your browser couldn’t save this change. Check storage permissions. You can still open the activities.";
    if(draw && focus) $(focus)?.focus({preventScroll:true});
    return ok;
  }
  host.onchange=e=>{
    const i=slots.indexOf(e.target.dataset.planStep);
    if(i<0)return;
    save(rows.map((r,j)=>j===i?{...r,done:e.target.checked}:r),"Checklist updated on this device.",
      '[data-plan-step="'+slots[i]+'"]');
  };
  host.onclick=e=>{
    const a=e.target.closest("[data-start]");
    if(!a)return;
    const i=Number(a.dataset.start);
    if(!save(rows.map((r,j)=>i===j?{...r,opened:true}:r),"","",false)&&day!==localDay())e.preventDefault();
  };
  swap.onclick=e=>{
    const button=e.target.closest("[data-pick]");
    const chosen=button && options.find(x=>x.id===button.dataset.pick);
    if(!chosen||openSlot<0)return;
    const steps=rows.map((r,i)=>i===openSlot?{card:chosen,done:false,opened:false}:r);
    if(save(steps,chosen.skill+" added to step "+(openSlot+1)+".",'[data-start="'+openSlot+'"]'))
      $('[data-step="'+slots[openSlot]+'"]').scrollIntoView({block:"center",behavior:"instant"});
  };
  function replace(regular) {
    const fixed = new Set(rows.filter(r=>r.done).map(r=>r.card.skill));
    const available = recommended.concat(options).filter(c=>!fixed.has(c.skill));
    const updated=rows.map((r,i)=>{
      if(r.done)return r;
      const card=regular?baseline[i]:available.find(c=>!fixed.has(c.skill)&&(!i?c.skill==="Course":c.skill!=="Course"));
      fixed.add(card.skill);
      return {card,done:false,opened:false};
    });
    save(updated,regular?"Regular rotation applied to unfinished steps.":"Suggestions updated. Your completed steps are unchanged.",
      regular?"#planStandard":"#planRefresh");
  }
  $("#planRefresh").onclick=()=>replace(false);
  $("#planStandard").onclick=()=>replace(true);
}
