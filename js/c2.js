import { $, $$, h, params, get, set, finished, logEvent, norm, shuffle, icon } from "./core.js";
import { base, arrow, meter, remember } from "./journey.js";
import { object } from "./objects.js";
import { check, recall, visit } from "./recall.js?v=academy31";
import { c2Lessons as lessons, c2Root as root, modules, c2Steps as steps, c2Resume } from "./c2-index.js?v=1";
import { loadDossiers } from "./c2-data.js?v=1";
import { seminarAudio, bindSeminarAudio } from "./seminar-audio.js";
import { stopStudyAudio } from "./study-audio.js";
import { mountRecorder } from "./recorder-v15.js";

const app = $("#app");
const labels = ["Read","Listen","Language","Write","Speak"];
const number = n => String(n).padStart(2, "0");
const caption = s => `<span class="eyebrow">${h(s)}</span>`;
const paragraphs = t => t.split("\n\n").map(s => `<p>${h(s)}</p>`).join("");
const prose = text => `<div class="c2-prose" lang="de">${paragraphs(text)}</div>`;
const phraseURL = root + "?practice=phrases";
const nav = `<nav class="sem-links" aria-label="C2 course">
  <a href="${root}">← All C2 lessons</a><a href="${phraseURL}">Phrase practice</a></nav>`;
const lastStep = id => c2Resume(id, get, finished(id));

function screen(name, body) {
  document.title = name + " · C2 | German Pocket Teacher";
  app.innerHTML = `<div class="seminar c2" data-stage="C2">${body}</div>`;
}

export async function openC2() {
  const unit = lessons.find(u => String(u.number) === params.get("lesson"));
  const deck = params.get("practice") === "phrases";
  if (!unit && !deck) return directory();
  const pack = await loadDossiers();
  if (unit) return lesson(unit, pack[unit.id]);
  practice(pack);
}

function directory() {
  const done = lessons.filter(u => finished(u.id)).length;
  const last = get("last:C2");
  const next = lessons.find(u => u.id === last && !finished(u.id)) ||
    lessons.find(u => !finished(u.id)) || lessons[0];
  const action = finished(next.id) ? "Revisit" : recall(next.id).viewed ? "Continue" : "Start";
  screen("Proficient German", `
    <div class="sem-links"><a href="${base}courses/">← All levels</a><a href="${base}planner/">My German plan</a></div>
    <header class="c2-cover"><div>${caption("C2 · 4 modules · 16 lessons")}
      <h1>Proficient German</h1>
      <p>Read between the lines, weigh competing accounts and defend a decision in German.</p>
      <div class="actions"><a class="button primary" id="c2-start" href="${next.url+lastStep(next.id)}">${action} lesson ${number(next.number)} ${arrow}</a>
        <a class="button" href="${phraseURL}">Phrase practice</a></div></div>
      <div class="c2-emblem">${object("C2")}</div>
    </header>
    <div class="c2-index">
      <div><div class="sem-row"><h2>Course modules</h2><span>${done} / ${lessons.length} complete</span></div>
        <label class="sem-search">${icon("search",18)}<input type="search" id="c2-search" placeholder="Search titles and skills" aria-label="Find a C2 lesson"></label>
        <p id="c2-empty" hidden role="status">No lessons match. Try a different title or skill.</p>
        ${modules.map(([name,desc],i) => {
          const rows = lessons.filter(u => u.group === i);
          return `<details class="c2-group" ${i===next.group?"open":""}>
            <summary><span>${number(i+1)}</span><span><b lang="de">${h(name)}</b><small>${h(desc)}</small></span>
            <small>${rows.filter(u=>finished(u.id)).length}/4</small></summary>
            ${rows.map(u => {
              const status = finished(u.id) ? "Complete" : recall(u.id).viewed ? "In progress" : "";
              return `<a class="c2-item" href="${u.url+lastStep(u.id)}">
                <span>${number(u.number)}</span><span><b lang="de">${h(u.title)}</b>
                <small>${h(u.goal)}</small>${u.project ? "<em>Module project</em>" : ""}
                ${status ? `<em>${status}</em>` : ""}</span>${arrow}</a>`;
            }).join("")}</details>`;
        }).join("")}
      </div>
      <aside><section class="paper">${caption("Your next lesson")}<h2 lang="de">${h(next.title)}</h2>
        <p>${h(next.goal)}</p>${meter(done,lessons.length,"C2 lessons")}
        <a href="${next.url+lastStep(next.id)}">${action} ${arrow}</a></section>
        <section class="paper"><h2>How to study</h2>
          <p>Read the new text, then listen to a recording from the C1 seminars. The C2 questions ask you to infer a speaker’s position and test it against the text.</p>
          <p>Compare your writing with a worked example. Defend it aloud, reveal the objection and compare your reply with a sample.</p>
          <p class="fine">Original, fictional practice material. Completion records study on this device. It does not certify a language level.</p>
          <a href="${base}academy/?review=1">Mistake notebook ${arrow}</a>
          <a href="${base}courses/C1/">Review C1 ${arrow}</a>
        </section></aside>
    </div>`);
  const groups = $$(".c2-group");
  $("#c2-search").oninput = e => {
    const term = norm(e.target.value);
    groups.forEach((box,i) => {
      const match = norm(modules[i].join(" ")).includes(term);
      for (const a of $$(".c2-item",box)) a.hidden = !match && !norm(a.textContent).includes(term);
      box.hidden = !$(".c2-item:not([hidden])",box);
      box.open = term ? !box.hidden : next.group===i;
    });
    $("#c2-empty").hidden = groups.some(g=>!g.hidden);
  };
}

// Match the source phrase including its inflection. Typing ae, oe, ue or ss
// is accepted. Viewing an answer never earns an independent recall mark.
function expression(unit, row, n) {
  const [phrase, hint] = row.phrases[n];
  const cut = row.text.indexOf(phrase);
  const before = row.text.slice(0,cut).split("\n\n").pop();
  const after = row.text.slice(cut+phrase.length).split("\n\n")[0];
  const key = "atlas:expression:"+unit.id+":"+n;
  const form = document.createElement("form");
  form.className = "paper sem-gap";
  form.innerHTML = `${caption("Recall the original wording")}
    <p class="sem-text" lang="de">${h(before)}<span class="sem-blank">[…]</span>${h(after)}</p>
    <label>Missing expression<input lang="de" autocomplete="off" maxlength="160" spellcheck="false" required></label>
    <div class="actions"><button class="primary">Check phrase</button>
      <button type="button" data-hint>Hint</button><button type="button" data-reveal>Show answer</button></div>
    <p role="status" class="sem-result"></p>`;
  let helped = false;
  const result = $(".sem-result",form);
  $("[data-hint]",form).onclick = () => { helped=true; result.textContent=hint; };
  $("[data-reveal]",form).onclick = () => {
    helped=true;
    result.innerHTML=`<b lang="de">${h(phrase)}</b> · ${h(hint)}`;
  };
  form.onsubmit = e => {
    e.preventDefault();
    const ok = norm($("input",form).value).replace(/\s+/g," ") === norm(phrase);
    const saved = helped || set(key,ok);
    result.innerHTML = (ok ? `Matches the text. <b lang="de">${h(phrase)}</b> · ${h(hint)}` :
      "Check the exact wording and inflection in the source. Other German expressions may also make sense.") +
      (helped ? " This attempt used help." : saved ? "" : " Could not save this attempt.");
    logEvent(key);
  };
  return form;
}

function practice(pack) {
  screen("Phrase practice", `<a href="${root}">← All C2 lessons</a>
    <h1>Phrase practice</h1><p>Restore the missing German expression from context. Try without help to move it out of “Still practising”.</p>
    <div class="sem-row"><label>Show <select id="c2-filter"><option value="all">All expressions</option>
      <option value="weak">Still practising</option>${modules.map(([name],i)=>`<option lang="de" value="${i}">${h(name)}</option>`).join("")}
    </select></label><button id="c2-mix">Shuffle</button></div><div id="c2-deck"></div>`);
  const rows = lessons.flatMap(unit=>pack[unit.id].phrases.map((_,n)=>({unit,n})));
  const deck = $("#c2-deck"), filter = $("#c2-filter");
  let list, pos;
  function draw(focus) {
    if (!list.length) {
      deck.innerHTML = '<p class="paper">All expressions recalled. Switch to all expressions to revisit them.</p>';
      return;
    }
    const {unit,n} = list[pos];
    deck.innerHTML = `<div class="sem-row"><h2>Phrase ${pos+1} of ${list.length}</h2>
      <a href="${unit.url}&step=phrases" lang="de">${h(unit.title)} ${arrow}</a></div>
      <div class="sem-row"><button id="c2-prev" ${!pos?"disabled":""}>Previous</button>
      <button id="c2-next">${pos===list.length-1?"Start over":"Next phrase"} ${arrow}</button></div>`;
    deck.lastElementChild.before(expression(unit,pack[unit.id],n));
    $("#c2-prev").onclick=()=>{pos--;draw(true);};
    $("#c2-next").onclick=()=>{pos++;if(pos===list.length)reset(false);else draw(true);};
    if (focus) $("input",deck).focus();
  }
  function reset(mix) {
    const f=filter.value;
    list=rows.filter(({unit,n})=> f==="all" || (f==="weak" ?
      get("atlas:expression:"+unit.id+":"+n)!==true : unit.group===Number(f)));
    if (mix) list=shuffle(list);
    pos=0;
    draw(false);
  }
  filter.onchange=()=>reset(false);
  $("#c2-mix").onclick=()=>reset(true);
  reset(false);
}
function question(q,i) {
  return `<div class="sem-question" data-question="${i}" lang="de">
    <h2>${h(q.prompt)}</h2>
    ${q.options.map((s,n)=>`<button data-opt="${n}" aria-pressed="false">
      <span>${String.fromCharCode(65+n)}</span>${h(s)}</button>`).join("")}
    <div class="sem-feedback" role="status"></div>
  </div>`;
}

function tasks(unit, row) {
  const [a,b,c] = row.questions;
  const range = unit.number===16 ? "260–310" : unit.project ? "210–260" : "125–165";
  return [
    `<section class="paper">${caption("Source A · "+row.genre)}
      ${prose(row.text)}${question(a,0)}</section>`,
    `<section class="paper">${caption("Source B · Listening")}<h2 lang="de">${h(row.source)}</h2>
      ${seminarAudio(b)}
      <p class="fine">Recording from ${row.audio}. Opening the transcript counts as help for this question.</p>
      ${question(b,1)}</section>`,
    `<section class="paper">${caption("Editing for precision")}
      ${prose(row.stem)}${question(c,2)}
      <details class="c2-help"><summary>Language note</summary><p lang="de">${h(row.craft)}</p></details>
    </section><div id="c2-gaps"></div>`,
    `<section class="paper sem-response">${caption("Synthesis · "+range+" words suggested")}
      <h2 lang="de">${h(row.writing)}</h2>
      <details class="c2-help"><summary>Revisit the two sources</summary>
        ${caption(row.genre)}${prose(row.text)}${caption(row.source)}${prose(b.text)}</details>
      <label>Your German draft<textarea lang="de" maxlength="12000" id="c2-draft" rows="9"></textarea></label>
      <small id="c2-count"></small>
      <details class="c2-help" id="c2-model"><summary>Compare with a worked response</summary>
        ${prose(row.model)}<div class="sem-example">${caption("Why this works")}<p lang="de">${h(row.insight)}</p></div>
        <p>This is one possible reading. Revise a sentence in your own draft and check what its new wording implies.</p>
      </details>
    </section>`,
    `<section class="paper">${caption("Oral defence")}<h2 lang="de">${h(row.speak)}</h2>
      <p>Give your first answer aloud. Then open the objection and respond without a script.</p>
      <details class="c2-help" id="c2-objection"><summary>Reveal the objection</summary>
        ${prose(row.objection)}<p>Restate the strongest point in the objection. Concede what you can and defend or revise one choice.</p>
        <details id="c2-reply" class="sem-example"><summary>Compare after speaking</summary>
          ${prose(row.reply)}<p lang="de"><b>${h(row.reflection)}</b></p>
          <p>Try again in your own words. Keep one useful turn of phrase and change the argument.</p>
        </details>
      </details>
      <div id="c2-recorder"></div></section>
    <section class="paper sem-checklist"><h2>Self-review</h2>
      <p class="fine">This records your practice. Writing and speech are self-assessed.</p>
      <details class="c2-help"><summary>Read your draft</summary><p lang="de" id="c2-own"></p>
        <button data-revise>Revise draft</button></details>
      <label><input type="checkbox" data-self><span lang="de">${h(row.criterion)}</span></label>
      <label><input type="checkbox" data-self>I used both sources and compared the effect of my wording with the model.</label>
      <label><input type="checkbox" data-self>I answered the objection aloud and explained which point I would revise or defend.</label>
      <p class="fine" id="c2-remaining" role="status"></p>
      <button id="c2-finish" class="primary">Mark complete</button></section>`
  ];
}

function bindWork(unit,row) {
  const id = unit.id;
  const draft = $("#c2-draft"), fields = $$("[data-self]");
  const draftKey = "draft:"+id, checksKey = "atlas:self:"+id;
  const fullKey = "pocket2:"+draftKey;
  const btn = $("#c2-finish"), note = $("#c2-remaining"), warn = $("#c2-warn");
  const ready = recall(id).items;
  const answers = row.questions.map((_,i)=>Boolean(ready[i]?.correct));
  let previous, conflict=false, unsaved=false;
  try {
    previous=localStorage.getItem(fullKey);
    if (previous!==null) {
      const v=JSON.parse(previous);
      if(typeof v==="string" && v.length<=12000) draft.value=v;
      else conflict=true;
    }
  } catch { conflict=true; }
  fields.forEach((el,i)=>el.checked=get(checksKey,[])[i]===true);
  function sync() {
    const complete=finished(id);
    const need=[];
    const words=draft.value.trim().match(/\S+/g)?.length || 0;
    $("#c2-count").textContent = words+" words"+(conflict || unsaved ? " · Not saved" :
      draft.value ? " · Saved in this browser" : " · Drafts stay in this browser");
    $("#c2-own").textContent=draft.value || "Noch kein Entwurf.";
    warn.textContent=conflict ? "The saved draft changed or could not be read. It has been preserved. Copy your work before reloading." :
      unsaved ? "Draft not saved. Check browser storage and copy your work before leaving." : "";
    answers.forEach((ok,i)=>{
      const step = $('[data-step="'+i+'"]');
      step.classList.toggle("c2-pass",ok);
      step.setAttribute("aria-label",labels[i]+(ok?", answered correctly":""));
      if(!ok) need.push(labels[i]);
    });
    if(!words || unsaved || conflict) need.push("saved draft");
    if(!fields.every(el=>el.checked)) need.push("self-review");
    btn.disabled=!complete && !!need.length;
    note.textContent=complete ? "Lesson marked complete on this device." :
      need.length ? "Still needed · "+need.join(" · ") : "Ready to mark complete.";
    btn.textContent=complete?"Undo completion":"Mark complete";
  }
  draft.oninput=()=>{
    if (!conflict) {
      try {
        if(localStorage.getItem(fullKey)!==previous) conflict=true;
        else {
          unsaved=!set(draftKey,draft.value);
          if(!unsaved) previous=JSON.stringify(draft.value);
        }
      } catch {unsaved=true;}
    }
    if(!conflict && !unsaved && fields[1].checked) {
      fields[1].checked=false;
      set(checksKey,fields.map(el=>el.checked));
    }
    sync();
  };
  fields.forEach(el=>el.onchange=()=>{
    if(!set(checksKey,fields.map(x=>x.checked))) el.checked=!el.checked;
    sync();
  });
  btn.onclick=()=>{
    if(set("lesson:"+id,!finished(id))) {
      logEvent("lesson:"+id);
      sync();
    }
  };
  const help=[false,false,false];
  $("#transcript").ontoggle=()=>{help[1]=true;};
  $("#sem-panel-2 .c2-help").ontoggle=()=>{help[2]=true;};
  $("#sem-panel-3 .c2-help").ontoggle=()=>{help[1]=true;};
  row.questions.forEach((q,i)=>{
    const host=$('[data-question="'+i+'"]');
    const result=$(".sem-feedback",host);
    const choices=$$("[data-opt]",host);
    choices.forEach((button,n)=>button.onclick=()=>{
      const ok=n===q.correct;
      check(id,i,ok,help[i] || (i===1 && $("#transcript").open));
      if(!ok) help[i]=true;
      answers[i]=answers[i] || ok;
      for(const b of choices) {
        b.setAttribute("aria-pressed",String(button===b));
        delete b.dataset.result;
      }
      result.dataset.result=button.dataset.result=ok?"yes":"no";
      result.innerHTML=`<b>${ok?"Richtig.":"Noch einmal."}</b> ${h(q.reasons[n])}`;
      logEvent("c2:"+id+":"+i);
      sync();
    });
  });
  sync();
}
function lesson(u,row) {
  const next=lessons[u.number];
  visit(u.id);
  remember(u.id);
  set("last:C2",u.id);
  screen(u.title, `<div class="c2-lesson">${nav}
    <header class="c2-heading">
      ${caption("C2 · "+(u.project?"Project":"Lesson")+" "+number(u.number)+" / "+lessons.length)}
      <h1 lang="de">${h(u.title)}</h1><p>${h(u.goal)}</p>
    </header>
    <div class="c2-steps" role="group" aria-label="Lesson sections">${steps.map((_,i)=>
      `<button data-step="${i}" aria-controls="sem-panel-${i}">${labels[i]}</button>`).join("")}
    </div>
    <p id="c2-warn" role="alert"></p>
    <div class="c2-panels" tabindex="-1">
      ${tasks(u,row).map((html,i)=>`<div hidden id="sem-panel-${i}" data-panel="${i}">${html}</div>`).join("")}
    </div>
    <div class="sem-row"><button id="c2-back">Previous</button>
      <button id="c2-forward" class="primary"></button>
      <a class="button" hidden id="c2-follow" href="${next ? next.url : root}">${next?"Next lesson":"Course overview"} ${arrow}</a>
    </div>
  </div>`);
  row.phrases.forEach((_,n)=>$("#c2-gaps").append(expression(u,row,n)));
  bindSeminarAudio(row.clip);
  bindWork(u,row);
  const recorder = $("#c2-recorder");
  let dispose = mountRecorder(recorder,u.id);
  window.addEventListener("pagehide",()=>dispose());
  window.addEventListener("pageshow",e=>{
    if(e.persisted) dispose=mountRecorder(recorder,u.id);
  });
  recorder.addEventListener("click",e=>{
    if(e.target.closest(".rec-start")) stopStudyAudio();
  });
  let step=0;
  function show(i,move=true) {
    if(i<0 || i>=steps.length)return;
    if(move){
      stopStudyAudio();
      const stop=$(".rec-stop",recorder);
      if(!stop.disabled) stop.click();
      else if(step===4 && i!==4 && $(".rec-start",recorder).disabled) {
        // A pending permission grant must never start a hidden recording.
        dispose();
        dispose=mountRecorder(recorder,u.id);
      }
      $("audio",recorder).pause();
      const url = new URL(location.href);
      url.searchParams.set("step",steps[i]);
      history.replaceState(null,"",url);
    }
    step=i;
    set("atlas:c2:step:"+u.id,steps[i]);
    for(const p of $$("[data-panel]",app)) p.hidden=Number(p.dataset.panel)!==i;
    for(const b of $$("[data-step]",app)) {
      if(Number(b.dataset.step)===i)b.setAttribute("aria-current","step");
      else b.removeAttribute("aria-current");
    }
    $("#c2-back").disabled=!i;
    $("#c2-forward").hidden=i===steps.length-1;
    $("#c2-forward").textContent="Next · "+(labels[i+1]||"");
    $("#c2-follow").hidden=i!==steps.length-1;
    if(move){
      $(".c2-steps").scrollIntoView({block:"start"});
      $(".c2-panels").focus({preventScroll:true});
    }
  }
  for(const b of $$("[data-step]",app))b.onclick=()=>show(+b.dataset.step);
  $("#c2-back").onclick=()=>show(step-1);
  $("#c2-forward").onclick=()=>show(step+1);
  $("[data-revise]").onclick=()=>{show(3);$("#c2-draft").focus();};
  show(Math.max(0,steps.indexOf(params.get("step"))),false);
}
