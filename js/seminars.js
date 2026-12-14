import { mountApplication } from "./application.js";
import {
  $,
  $$,
  h,
  params,
  data,
  norm,
  get,
  set,
  icon,
  finished,
  logEvent,
  shuffle,
} from "./core.js";
import { base, arrow, remember, meter } from "./journey.js";
import { object } from "./objects.js";
import { check, visit, recall } from "./recall.js?v=academy31";
import { seminars, courseHome, series } from "./seminar-index.js";
import { seminarAudio, bindSeminarAudio } from "./seminar-audio.js";
import { stopStudyAudio } from "./study-audio.js";
import { mountRecorder } from "./recorder-v15.js";

const root = $("#app");
const num = (n) => String(n).padStart(2, "0");
const phrasesUrl = (l) =>
  courseHome(l) + (l === "C1" ? "?" : "&") + "practice=phrases";
const brand = (l) => (l === "C1" ? "Advanced German" : l + " workshops");
const label = (text) => `<span class="eyebrow">${h(text)}</span>`;
const nav = (l, unit) =>
  `<nav class="sem-links" aria-label="Course shortcuts"><a href="${courseHome(l)}">← ${brand(l)}</a><a href="${unit ? phrasesUrl(l) : base + "academy/?review=1"}">${unit ? "Phrase practice" : "Mistake notebook"}</a></nav>`;
const statusOf = (u) =>
  finished(u.id) ? "Complete" : recall(u.id).viewed ? "Started" : "";
const moduleNo = (u) => (u.level === "C1" ? Math.floor((u.number - 1) / 5) : 0);
const nameOf = (u) =>
  u.level === "C1" ? series[moduleNo(u)] : "Four-skill practice";
const steps = ["read", "listen", "phrases", "respond"];
const stepNames = ["Read", "Listen", "Language", "Respond"];
function screen(title, body) {
  document.title = title + " | German Pocket Teacher";
  root.innerHTML = `<div class="seminar">${body}</div>`;
}

export async function openSeminars(l) {
  const items = seminars.filter((u) => u.level === l);
  const route = params.get(l === "C1" ? "lesson" : "workshop");
  const u = items.find((x) => String(x.number) === route);
  if (!u && params.get("practice") !== "phrases") return directory(l, items);
  const pack = await data("seminars");
  if (!u) return phraseBank(l, items, pack);
  return lesson(u, items, pack[u.id]);
}

function directory(l, items) {
  const c = l === "C1",
    groups = c ? series : [nameOf(items[0])];
  const done = items.filter((x) => finished(x.id)).length;
  const last = get("last:" + (c ? l : l + "-workshop"));
  const next =
    items.find((x) => x.id === last && !finished(x.id)) ||
    items.find((x) => !finished(x.id)) ||
    items[0];
  const title = brand(l);
  screen(
    l + " · " + (c ? "Advanced German" : "Workshops"),
    `
 <header class="sem-cover" data-stage="${l}"><div class="sem-head">${label(c ? "C1 · 8 modules · 40 lessons" : l + " · 4 independent workshops")}
 <h1>${title}</h1><p>${c ? "Compare written and spoken sources, read between the lines and defend a position in German." : "Read a message, listen for a change of plan and make your own case in German."}</p>
 <div class="actions"><a class="button primary" href="${next.url}">${done === items.length ? "Revisit" : statusOf(next) ? "Continue" : "Start"} ${c ? "lesson" : "workshop"} ${num(next.number)} ${arrow}</a><a href="${phrasesUrl(l)}">Practise ${items.length * 2} phrases</a></div></div>
 <div class="sem-emblem">${object(l)}</div></header>
 <div class="sem-grid"><div><div class="sem-row"><h2>${c ? "Course modules" : "Workshops"}</h2><span>${done} / ${items.length} complete</span></div>
 <label class="sem-search">${icon("search", 18)}<input id="seminar-find" type="search" aria-label="Find a lesson" placeholder="Search titles and skills"></label>
 <p id="sem-empty" role="status" hidden>No matches. Try a different word or lesson number.</p>
 ${groups
   .map((group, i) => {
     const rows = items.filter((u) => moduleNo(u) === i);
     return `<details class="sem-group" ${moduleNo(next) === i ? "open" : ""}><summary><span class="sem-code">${num(i + 1)}</span><span>${h(group)}<small>${rows.filter((u) => finished(u.id)).length} of ${rows.length} complete</small></span>${icon("down", 18)}</summary>
 ${rows.map((u) => `<a class="sem-item" href="${u.url}"><span>${num(u.number)}</span><span><b>${h(u.title)}</b><small>${h(u.goal)}</small>${statusOf(u) ? `<small class="sem-mark">${statusOf(u)}</small>` : ""}</span>${finished(u.id) ? icon("check") : arrow}</a>`).join("")}</details>`;
   })
   .join("")}</div>
 <aside><section class="paper">${label("Your next step")}<h2>${h(next.title)}</h2><p>${h(next.goal)}</p>${meter(done, items.length, l + " lessons")}<a href="${next.url}">${done === items.length ? "Review" : "Open"} ${c ? "lesson" : "workshop"} ${num(next.number)} ${arrow}</a></section>
 <section class="paper"><h2>How to study</h2><p>Read the first source. Listen before opening the transcript. Compare the two viewpoints in your own words.</p><p class="fine">Original practice with generated German audio. Reading and listening have answer keys. You assess your writing and speaking against a model.</p>
 <a href="${base}academy/?review=1">Mistake notebook ${arrow}</a>
 <a href="${base}courses/">All course levels ${arrow}</a><a href="${base}academy/?papers=${l}">${l} four-skill papers ${arrow}</a>
 <a href="${base}planner/">Plan my study time ${arrow}</a>
 ${c ? `<a href="${courseHome("B2")}">Warm up with B2 ${arrow}</a>` : `<a href="${base}certification/advanced/?level=${l}">Timed ${l} exam modules ${arrow}</a><a href="${base}courses/${l}/">All ${l} lessons ${arrow}</a>`}
 </section></aside></div>`,
  );
  const groupsUI = $$(".sem-group");
  $("#seminar-find").oninput = (e) => {
    const term = norm(e.target.value);
    groupsUI.forEach((group, i) => {
      const matches = norm(groups[i]).includes(term);
      for (const row of $$(".sem-item", group))
        row.hidden = !matches && !norm(row.textContent).includes(term);
      group.hidden = !$(".sem-item:not([hidden])", group);
      group.open = term ? !group.hidden : moduleNo(next) === i;
    });
    $("#sem-empty").hidden = groupsUI.some((x) => !x.hidden);
  };
}

function phraseBank(l, items, pack) {
  const phrases = items.flatMap((u) =>
    pack[u.id].questions.map((q, i) => ({
      ...q,
      u,
      key: "atlas:expression:" + u.id + ":" + i,
    })),
  );
  screen(
    l + " phrase practice",
    nav(l, false) +
      `
 <div class="sem-head">${label(l + " · Active recall")}<h1>Phrase practice</h1>
 <p>Complete each sentence from memory. Open a hint for the meaning or compare your wording with the source.</p></div>
 <div class="sem-row"><label>Show <select id="sem-filter"><option value="all">All expressions</option><option value="weak">Still practising</option>${l === "C1" ? series.map((x, i) => `<option value="${i}">${num(i + 1)} · ${h(x)}</option>`).join("") : ""}</select></label>
 <button id="sem-mix">Shuffle</button></div><div id="sem-deck"></div>`,
  );
  let list = [],
    pos = 0;
  function reset(mix) {
    const filter = $("#sem-filter").value;
    list = phrases.filter(
      (x) =>
        filter === "all" ||
        (filter === "weak"
          ? !get(x.key, false)
          : moduleNo(x.u) === Number(filter)),
    );
    if (mix) list = shuffle(list);
    pos = 0;
    draw();
  }
  function draw() {
    const x = list[pos],
      box = $("#sem-deck");
    if (!x) {
      box.innerHTML =
        '<p class="paper">You have recalled every phrase. Choose all expressions to practise again.</p>';
      return;
    }
    box.innerHTML = `<section class="paper sem-practice">
 <div class="sem-row">${label("Phrase " + (pos + 1) + " of " + list.length)}<a href="${x.u.url}&step=phrases">${h(x.u.title)} ${arrow}</a></div>
 ${gapExercise(x, x.key)}
 <div class="sem-row"><button id="sem-prev" ${pos === 0 ? "disabled" : ""}>Previous</button><button id="sem-next">${pos === list.length - 1 ? "Back to first" : "Next phrase"} ${arrow}</button></div></section>`;
    bindGaps();
    $("#sem-prev").onclick = () => {
      pos--;
      draw();
      $(".sem-gap input").focus();
    };
    $("#sem-next").onclick = () => {
      pos = (pos + 1) % list.length;
      draw();
      $(".sem-gap input").focus();
    };
  }
  $("#sem-filter").onchange = () => reset(false);
  $("#sem-mix").onclick = () => reset(true);
  reset(false);
}
function gapExercise(q, key) {
  const [before, after] = q.text.split(q.phrase);
  return `<form class="sem-gap" data-key="${key}" data-answer="${h(q.phrase)}">
 <p lang="de" class="sem-text">${h(before)}<span class="sem-blank">[…]</span>${h(after)}</p>
 <label>Missing expression<input type="text" lang="de" autocomplete="off" required maxlength="160" spellcheck="false"></label>
 <div class="actions"><button class="primary">Check phrase</button><button type="button" data-hint>Hint</button><button type="button" data-reveal>Show answer</button></div>
 <small hidden>${h(q.meaning)}</small><p role="status" class="sem-result"></p></form>`;
}
function bindGaps() {
  for (const form of $$(".sem-gap")) {
    const { key, answer } = form.dataset;
    const info = $(".sem-result", form),
      hint = $("small", form);
    let revealed = false;
    $("[data-hint]", form).onclick = () => (hint.hidden = false);
    $("[data-reveal]", form).onclick = () => {
      info.textContent = answer;
      hint.hidden = false;
      revealed = true;
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const ok =
        norm($("input", form).value).replace(/\s+/g, " ") === norm(answer);
      info.textContent = ok
        ? "Matches the source. " + answer
        : "Try again. We check the expression used in the original, so other valid wording may differ.";
      if (!revealed) set(key, ok);
      if (ok) hint.hidden = false;
      logEvent(key);
    };
  }
}

// One short, worked language contrast per module. B1 and B2 have separate prompts.
const forms = [
  [
    "Qualifying a conclusion",
    "Use a modal verb plus a passive alternative to avoid presenting an inference as a fact.",
    "Das Ergebnis beweist den Erfolg.",
    "Das Ergebnis ließe sich als Hinweis auf einen Erfolg deuten.",
    "Rewrite a claim from the source with „dürfte“ or „ließe sich“.",
  ],
  [
    "Reporting someone else’s words",
    "Konjunktiv I attributes a statement. Where the form matches the indicative, Konjunktiv II can clarify the distance.",
    "Die Sprecher sagen: „Wir haben noch Zeit.“",
    "Die Sprecher erklärten, sie hätten noch Zeit.",
    "Report the speaker’s main point in indirect speech.",
  ],
  [
    "Making a condition explicit",
    "Put the finite verb first in a conditional clause without wenn. The main clause begins with the finite verb too.",
    "Wenn das Team zustimmt, können wir starten.",
    "Stimmte das Team zu, könnten wir starten.",
    "Turn one requirement into a hypothetical condition.",
  ],
  [
    "Unpacking an instruction",
    "Replace a nominal phrase with a verb. Preserve who must act, by when and under what conditions.",
    "Nach Erhalt der Unterlagen ist eine Bestätigung erforderlich.",
    "Sobald Sie die Unterlagen erhalten, bestätigen Sie bitte den Eingang.",
    "Explain one rule directly to a visitor. Use Sie.",
  ],
  [
    "Testing an alternative",
    "Use a past counterfactual to distinguish the study that actually took place from a possible design.",
    "Die Gruppen waren unterschiedlich groß.",
    "Wären die Gruppen gleich groß gewesen, hätte man sie besser vergleichen können.",
    "Name a change that would have made the evidence stronger.",
  ],
  [
    "Interpreting a text",
    "Mark an interpretation with a modal verb and anchor it in an observable detail.",
    "Die Pause bedeutet Ablehnung.",
    "Die lange Pause könnte als Zeichen der Ablehnung verstanden werden.",
    "Offer a second reading of the passage and cite the detail that supports it.",
  ],
  [
    "Granting a point",
    "Acknowledge one advantage before adding a counterargument. Zwar and allerdings can span two sentences.",
    "Das Verfahren ist einfach. Es ist ungerecht.",
    "Zwar ist das Verfahren einfach, allerdings benachteiligt es manche Gruppen.",
    "Use zwar and allerdings to weigh conflicting interests.",
  ],
  [
    "Synthesising sources",
    "Use während for contrast and an explicit source for each claim. Avoid implying causality.",
    "Der Bericht nennt Kosten. Die Leitung betont den Nutzen.",
    "Während der Bericht die Kosten beziffert, hebt die Leitung den Nutzen hervor.",
    "Join a detail from each source and make their relationship clear.",
  ],
  [
    "Linking events",
    "Put the conjugated verb at the end after weil. Use deshalb followed by the verb to introduce the result.",
    "Ich bin verhindert. Ich melde mich morgen.",
    "Weil ich verhindert bin, melde ich mich morgen.",
    "Explain a change of plan using weil.",
  ],
  [
    "A polite alternative",
    "Use könnten with a conditional clause. Keep the proposal distinct from a firm commitment.",
    "Wir ändern den Termin.",
    "Falls der Termin ungünstig ist, könnten wir ihn verlegen.",
    "Suggest a compromise using falls and könnten.",
  ],
];
function language(u, unit) {
  const [title, tip, plain, model, task] =
    forms[u.level === "C1" ? moduleNo(u) : u.level === "B1" ? 8 : 9];
  return `<section class="paper sem-form">${label("Language focus")}<h2>${h(title)}</h2><p>${h(tip)}</p>
 <div lang="de" class="sem-example"><p>${h(plain)}</p><p>→ ${h(model)}</p></div><b>${h(task)}</b></section>
 <h2>Recall the original phrasing</h2>
 ${unit.questions.map((q, i) => `<section class="paper">${gapExercise(q, "atlas:expression:" + u.id + ":" + i)}</section>`).join("")}`;
}
function understand(q, i) {
  return `<section class="paper sem-source">${label(i === 0 ? "Source A · Reading" : "Source B · Listening")}
 ${i === 0 ? `<p class="sem-text" lang="de">${h(q.text)}</p>` : seminarAudio(q)}
 <div class="sem-question" lang="de"><h2>${h(q.prompt)}</h2>
 ${q.options.map((o, k) => `<button data-opt="${k}" aria-pressed="false"><span>${String.fromCharCode(65 + k)}</span>${h(o)}</button>`).join("")}</div>
 <div class="sem-feedback" role="status" lang="de"></div></section>`;
}
function bindQuestion(id, q, index, updateReview) {
  const panel = $("[data-step-panel='" + index + "']");
  let assisted = false;
  const transcript = $("#transcript", panel);
  if (transcript) transcript.ontoggle = () => (assisted = true);
  const feedback = $(".sem-feedback", panel);
  for (const b of $$("[data-opt]", panel)) {
    b.onclick = () => {
      const correct = Number(b.dataset.opt) === q.correct;
      check(id, index, correct, assisted || !!transcript?.open);
      logEvent("seminar:" + id + ":" + index);
      for (const v of $$("[data-opt]", panel)) {
        v.setAttribute("aria-pressed", String(v === b));
        delete v.dataset.result;
      }
      b.dataset.result = correct ? "yes" : "no";
      feedback.dataset.result = b.dataset.result;
      feedback.innerHTML = `<b>${correct ? "Richtig." : "Noch einmal."}</b> ${h(q.feedback)}`;
      if (!correct) assisted = true;
      $("button[data-step='" + index + "']").classList.toggle(
        "checked",
        correct,
      );
      updateReview();
    };
  }
}
function respond(u, unit) {
  const idLabel =
    u.id === "C1-40"
      ? "Compare with a full model"
      : "Compare with a short model";
  const target =
    u.level === "B1"
      ? "40–60"
      : u.level === "B2"
        ? "80–120"
        : u.number === 40
          ? "220–280"
          : u.number % 5 === 0
            ? "150–200"
            : "80–120";
  return `<section class="paper sem-response">
 ${label("Write · " + target + " words suggested")}<h2 lang="de">${h(unit.write)}</h2>
 <details><summary>Revisit the two sources</summary>${unit.questions.map((q) => `<p lang="de">${h(q.text)}</p>`).join("")}</details>
 ${unit.extension ? `<div class="sem-example"><b>Module challenge</b><p lang="de">${h(unit.extension)}</p><small>Work this point into your response. Give evidence, an alternative view and one limitation.</small></div>` : ""}
 <label>Your draft<textarea lang="de" rows="7" id="sem-draft" maxlength="12000"></textarea></label><small id="sem-count"></small>
 <details id="sem-model"><summary>${idLabel}</summary>${unit.model
   .split("\n\n")
   .map((paragraph) => `<p class="sem-text" lang="de">${h(paragraph)}</p>`)
   .join(
     "",
   )}<p class="fine">This model illustrates one approach. Compare the wording, then improve a sentence in your own draft.</p></details>
 </section>
 <section class="paper">${label("Speak · On your own")}<h2 lang="de">${h(unit.speak)}</h2>
 <p>Speak without reading your draft. If you like, record a second attempt and compare how clearly you make your point.</p><div id="sem-recorder"></div></section>
 <section class="paper sem-checklist"><h2>Self-review</h2>
 <p class="fine">Check your work yourself. Marking it complete records practice only. There is no automatic writing or speaking score.</p>
 ${["I used a detail from each source accurately.", "I compared my draft with the model and checked my wording.", "I answered the speaking prompt aloud."].map((v, i) => `<label><input type="checkbox" data-self="${i}">${v}</label>`).join("")}
 <p id="sem-remaining" class="fine" role="status"></p>
 <button class="primary" id="sem-complete">Mark complete</button></section>`;
}

function bindResponse(u) {
  const draft = $("#sem-draft"),
    key = "draft:" + u.id,
    record = "atlas:self:" + u.id;
  const fields = $$("[data-self]");
  const count = (saved = true) =>
    ($("#sem-count").textContent =
      (draft.value.trim().match(/\S+/g) || []).length +
      " words · " +
      (saved ? "Draft stays in this browser" : "Could not save draft"));
  draft.value = get(key, "");
  count();
  fields.forEach((el, i) => (el.checked = get(record, [])[i] === true));
  const btn = $("#sem-complete"),
    note = $("#sem-remaining");
  const sync = () => {
    const done = finished(u.id);
    const need = [];
    if (!done) {
      const hits = recall(u.id).items;
      if (!hits[0]?.correct) need.push("answer the reading question correctly");
      if (!hits[1]?.correct)
        need.push("answer the listening question correctly");
      if (!draft.value.trim()) need.push("write your draft");
      if (!fields.every((f) => f.checked)) need.push("finish the self-review");
    }
    note.textContent = need.length
      ? "To finish, " + need.join(", ") + "."
      : done
        ? "Marked complete on this device."
        : "Ready to mark complete.";
    btn.disabled = need.length > 0;
    btn.textContent = done ? "Undo completion" : "Mark complete";
  };

  draft.oninput = () => {
    count(set(key, draft.value));
    sync();
  };
  fields.forEach(
    (el) =>
      (el.onchange = () => {
        set(
          record,
          fields.map((v) => v.checked),
        );
        sync();
      }),
  );
  btn.onclick = () => {
    if (set("lesson:" + u.id, !finished(u.id))) {
      logEvent("lesson:" + u.id);
      sync();
    }
  };
  sync();
  return sync;
}
function lesson(u, items, unit) {
  const { level: l, id, number } = u,
    next = items[number];
  visit(id);
  set("last:" + (l === "C1" ? l : l + "-workshop"), id);
  if (l === "C1") remember(id);
  const part = l === "C1" ? "Lesson" : "Workshop";
  const subtitle = [
    l,
    nameOf(u),
    part + " " + num(number) + " / " + items.length,
  ].join(" · ");
  screen(
    l + " · " + u.title,
    nav(l, true) +
      `
 <header class="sem-title">${label(subtitle)}<h1>${h(u.title)}</h1><p>${h(u.goal)}</p></header>
 <div class="sem-steps" role="group" aria-label="Lesson sections">${steps.map((s, i) => `<button data-step="${i}" aria-controls="sem-panel-${i}"><span>${i + 1}</span>${stepNames[i]}</button>`).join("")}</div>
 <div class="sem-lesson" tabindex="-1">${[understand(unit.questions[0], 0), understand(unit.questions[1], 1), language(u, unit), respond(u, unit)].map((body, i) => `<div hidden id="sem-panel-${i}" data-step-panel="${i}">${body}</div>`).join("")}</div>
 <div class="sem-row sem-bottom"><button id="sem-back">Previous</button><button id="sem-forward" class="primary"></button>
 <a hidden class="button" id="sem-next" href="${next ? next.url : courseHome(l)}">${next ? "Next " + part.toLowerCase() : "Course overview"} ${arrow}</a></div>`,
  );
  let cleanup = mountRecorder($("#sem-recorder"), id);
  window.addEventListener("pagehide", () => cleanup());
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) cleanup = mountRecorder($("#sem-recorder"), id);
  });
  $("#sem-recorder").addEventListener("click", (e) => {
    if (e.target.closest(".rec-start")) stopStudyAudio();
  });
  const sync = bindResponse(u);
  unit.questions.forEach((q, i) => bindQuestion(id, q, i, sync));
  bindSeminarAudio(unit.clip);
  bindGaps();
  const forward = $("#sem-forward"),
    back = $("#sem-back");
  let current = 0;
  function show(i, move = false) {
    if (i < 0 || i >= steps.length) return;
    current = i;
    if (move) {
      stopStudyAudio();
      if (!$(".rec-stop").disabled) $(".rec-stop").click();
      $(".rec-playback").pause();
      const url = new URL(location.href);
      url.searchParams.set("step", steps[i]);
      history.replaceState(null, "", url);
    }
    for (const p of $$("[data-step-panel]"))
      p.hidden = Number(p.dataset.stepPanel) !== i;
    for (const b of $$("[data-step]")) {
      if (Number(b.dataset.step) === i) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    }
    back.disabled = !i;
    forward.hidden = i === 3;
    forward.textContent = "Next · " + (stepNames[i + 1] || "");
    $("#sem-next").hidden = i !== 3;
    if (move) {
      $(".sem-steps").scrollIntoView({ block: "start" });
      $(".sem-lesson").focus({ preventScroll: true });
    }
  }
  for (const b of $$("[data-step]")) {
    const i = Number(b.dataset.step);
    b.onclick = () => show(i, true);
    if (i < 2 && recall(id).items[i]?.correct) b.classList.add("checked");
  }
  back.onclick = () => show(current - 1, true);
  forward.onclick = () => show(current + 1, true);
  show(Math.max(0, steps.indexOf(params.get("step"))));
  if (l === "C1") {
    const box = document.createElement("div");
    box.className = "paper";
    $('[data-step-panel="2"]').prepend(box);
    mountApplication(box, id);
  }
}
