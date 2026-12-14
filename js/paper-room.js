import { $, $$, h, data, params, get, set, logEvent } from "./core.js";
import {
  badge,
  campus,
  choices,
  listenBox,
  bindListen,
  mark,
  render,
} from "./evaluation.js";
import { mountRecorder } from "./recorder-v15.js";
import { stopStudyAudio } from "./study-audio.js";
const levels = ["B1", "B2", "C1"];
const titles = ["Reading", "Listening", "Writing", "Speaking"];
const spec = { B1: [22, 60, 1], B2: [34, 120, 2], C1: [45, 180, 3] };
const route = campus + "?papers=";
const key = (id) => "atlas:paper:" + id;
const isAnswer = (n) => Number.isInteger(n) && n >= 0 && n <= 2;
const tidy = (s, len) => (typeof s === "string" ? s.slice(0, len) : "");
function read(id) {
  const r = get(key(id), {});
  if (
    !["running", "submitted", "expired"].includes(r.state) ||
    !Number.isSafeInteger(r.start) ||
    r.start <= 0
  )
    return null;
  const timed = r.timed === true;
  return {
    state: r.state,
    start: r.start,
    timed,
    section: [0, 1, 2, 3].includes(r.section) ? r.section : 0,
    answers: Array.from({ length: 8 }, (_, i) =>
      isAnswer(r.answers?.[i]) ? r.answers[i] : null,
    ),
    help: r.help === true,
    writing: tidy(r.writing, 12000),
    speaking: tidy(r.speaking, 5000),
    checked: Array.from({ length: 6 }, (_, i) => r.checked?.[i] === true),
  };
}
function left(id, r) {
  return Math.max(
    0,
    Math.ceil((r.start + spec[id.slice(0, 2)][0] * 60000 - Date.now()) / 1000),
  );
}
function score(r, p, at) {
  return p.questions
    .slice(at, at + 4)
    .filter((q, i) => r.answers[i + at] === q.correct).length;
}
function scores(r, p) {
  return `<div class="ed-scores">${titles.map((t, i) => `<div><span>${t}</span><strong>${i < 2 ? score(r, p, i * 4) + " / 4" : r.checked.slice((i - 2) * 3, (i - 1) * 3).filter(Boolean).length + " / 3"}</strong><small>${i > 1 ? "Self-checks" : i === 1 && r.help ? "Transcript used" : "Answer key"}</small></div>`).join("")}</div>`;
}
export async function paperRoom() {
  const pack = await data("practice-papers");
  const id = params.get("paper");
  const p = Object.hasOwn(pack, id) ? pack[id] : null;
  const level =
    p?.level ||
    (levels.includes(params.get("papers")) ? params.get("papers") : "B1");
  const [minutes, words, spoken] = spec[level];
  if (!p) {
    render(
      "Four-skill papers",
      `<header class="ed-hero">${badge("B1 · B2 · C1")}<h1>Four-skill papers</h1><p>Work through one situation in German. Read, listen and make your case in writing and aloud. Choose a timed session or work at your own pace.</p>
 <nav class="actions" aria-label="Paper level">${levels.map((l) => `<a class="button ${l === level ? "primary" : ""}" ${l === level ? 'aria-current="page"' : ""} href="${route + l}">${l}</a>`).join("")}</nav></header>
 <div class="ed-papers">${Object.entries(pack)
   .filter(([, paper]) => paper.level === level)
   .map(([code, paper]) => {
     const state = read(code);
     const live = state?.state === "running",
       expired = live && state.timed && !left(code, state);
     return `<article class="ed-card">${badge(level + " · Paper " + code.at(-1))}<h2 lang="de">${h(paper.title)}</h2>
 <p>${!state ? minutes + " minutes or untimed · 8 questions, writing and speaking" : live && !expired ? "In progress · " + (state.timed ? Math.ceil(left(code, state) / 60) + " min left" : "Untimed") : expired || state.state === "expired" ? "Time elapsed" : "Submitted"}</p>
 <a class="button" href="${route + level + "&paper=" + code}">${state ? (live && !expired ? "Resume paper" : "View results") : "Explore paper"} →</a></article>`;
   })
   .join("")}</div>
 <p class="fine">Original independent practice. These shorter papers use our own timings and scoring. They do not predict an official examination result. Writing and speaking use a self-review checklist.</p>
 <div class="actions"><a href="/German-Pocket-Teacher/certification/">A1 and A2 mock exams</a>${level !== "C1" ? `<a href="/German-Pocket-Teacher/certification/advanced/?level=${level}">${level} single-skill modules</a>` : '<a href="/German-Pocket-Teacher/courses/C1/">C1 lessons</a>'}</div>`,
      false,
    );
    return;
  }
  const back = `<a href="${route + level}">← All ${level} papers</a>`;
  const top = `<div class="ed-top">${back}${badge(level + " · Paper " + id.at(-1))}</div><h1 lang="de">${h(p.title)}</h1>`;
  let state = read(id),
    timer,
    cleanup = null;
  const expired = () =>
    state?.state === "running" && state.timed && left(id, state) <= 0;
  const save = () => set(key(id), state);
  function intro() {
    render(
      p.title,
      top +
        `<section class="ed-card"><h2>Before you start</h2><p>Read the text, answer four questions, listen and answer four more. Write about ${words} words and give a ${spoken}-minute spoken response. Only the first two sections are scored automatically.</p>
 <p>In timed mode, the clock keeps running if you leave. Your latest answers will be submitted when time runs out. Transcripts are available for supported practice. Optional recordings stay on this page until you leave or submit. Download yours first if you want to keep it.</p>
 <div class="actions"><button id="ed-timed" class="primary">Start · ${minutes} min</button><button id="ed-free">Start untimed</button></div></section>`,
      false,
    );
    $("#ed-timed").onclick = () => start(true);
    $("#ed-free").onclick = () => start(false);
  }
  function start(timed) {
    state = {
      state: "running",
      start: Date.now(),
      timed,
      section: 0,
      answers: Array(8).fill(null),
      help: false,
      writing: "",
      speaking: "",
      checked: Array(6).fill(false),
    };
    if (!save()) {
      state = read(id);
      return;
    }
    room();
  }
  function exit() {
    clearInterval(timer);
    stopStudyAudio();
    cleanup?.();
    cleanup = null;
  }
  function submit(automatic) {
    if (state?.state !== "running") return;
    if ($(".ed-script")?.open) state.help = true;
    exit();
    state.state = automatic || expired() ? "expired" : "submitted";
    save();
    logEvent("paper:" + id);
    results();
  }
  function tick() {
    if (state?.state !== "running") return;
    if (expired()) return submit(true);
    const time = $("#ed-clock");
    if (!time) return;
    const s = left(id, state);
    time.textContent = state.timed
      ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + " left"
      : "Untimed";
  }
  function update() {
    const n = state.answers.filter(isAnswer).length;
    $("#ed-count").textContent =
      n +
      " of 8 answered · " +
      (state.writing.trim() ? "Writing saved" : "No writing yet");
    $("#ed-words").textContent =
      (state.writing.trim().match(/\S+/g) || []).length + " words";
  }
  function change(index, move = true) {
    if (expired()) return submit(true);
    if (move) {
      stopStudyAudio();
      if (!$(".rec-stop").disabled) $(".rec-stop").click();
      $(".rec-playback").pause();
    }
    state.section = index;
    for (const b of $$("[data-paper-tab]")) {
      const active = Number(b.dataset.paperTab) === index;
      if (active) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    }
    for (const div of $$("[data-ed-section]"))
      div.hidden = Number(div.dataset.edSection) !== index;
    $("#ed-previous").disabled = index === 0;
    $("#ed-forward").hidden = index === 3;
    $("#ed-submit").hidden = index !== 3;
    $("#ed-confirmation").hidden = true;
    if (move) {
      save();
      $(".ed-tabs").scrollIntoView({ block: "start" });
      $("[data-ed-section='" + index + "'] h2").focus({ preventScroll: true });
    }
  }
  function room() {
    if (expired()) return submit(true);
    const fields = (a) =>
      p.questions
        .slice(a, a + 4)
        .map((q, i) => choices(q, a + i, state.answers[a + i]))
        .join("");
    render(
      p.title,
      top +
        `
 <div class="ed-time"><span id="ed-count"></span><b id="ed-clock" role="timer"></b></div>
 <nav class="ed-tabs" aria-label="Paper sections">${titles.map((t, i) => `<button data-paper-tab="${i}">${i + 1} · ${t}</button>`).join("")}</nav>
 <section class="ed-card" data-ed-section="0"><h2 tabindex="-1">Reading</h2><div lang="de"><p class="ed-source">${h(p.reading)}</p>${fields(0)}</div></section>
 <section class="ed-card" data-ed-section="1"><h2 tabindex="-1">Listening</h2>${listenBox(p.listening)}<div lang="de">${fields(4)}</div></section>
 <section class="ed-card" data-ed-section="2"><h2 tabindex="-1">Writing</h2><p lang="de">${h(p.writing.task)}</p><label>Your answer · aim for ${words} words<textarea id="ed-writing" rows="10" maxlength="12000" lang="de"></textarea></label><small id="ed-words"></small></section>
 <section class="ed-card" data-ed-section="3"><h2 tabindex="-1">Speaking</h2><p lang="de">${h(p.speaking.task)}</p><label>Optional notes · speak for ${spoken} min<textarea id="ed-speaking" rows="4" maxlength="5000" lang="de"></textarea></label><div id="ed-voice"></div></section>
 <div class="ed-top"><button id="ed-previous">Previous</button><button class="primary" id="ed-forward">Next section →</button><button id="ed-submit" class="primary">Finish paper</button></div>
 <section class="ed-card" id="ed-confirmation" hidden><h2>Submit this attempt?</h2><p></p><div class="actions"><button id="ed-final" class="primary">Submit answers</button><button id="ed-return">Keep working</button></div></section>
 <small id="ed-store" role="status">Autosaved in this browser. Download any recording before submitting.</small>`,
    );
    bindListen(p.clip, () => {
      state.help = true;
      persist();
    });
    cleanup = mountRecorder($("#ed-voice"), id);
    function persist() {
      if (!save())
        $("#ed-store").textContent =
          "Could not save. Keep this tab open and copy your draft.";
    }
    for (const b of $$("[data-paper-tab]"))
      b.onclick = () => change(Number(b.dataset.paperTab));
    for (const f of $$(".ed-options"))
      f.onchange = (e) => {
        if (expired()) return submit(true);
        state.answers[Number(f.dataset.index)] = Number(e.target.value);
        update();
        persist();
      };
    for (const k of ["writing", "speaking"]) {
      const field = $("#ed-" + k);
      field.value = state[k];
      field.oninput = () => {
        if (expired()) return submit(true);
        state[k] = field.value;
        update();
        persist();
      };
    }
    $("#ed-previous").onclick = () => change(state.section - 1);
    $("#ed-forward").onclick = () => change(state.section + 1);
    $("#ed-submit").onclick = () => {
      const confirm = $("#ed-confirmation");
      confirm.hidden = false;
      $("p", confirm).textContent =
        8 -
        state.answers.filter(isAnswer).length +
        " unanswered questions. " +
        (state.writing.trim() ? "" : "Your written response is empty. ") +
        "This closes the attempt and discards the local recording.";
      $("#ed-return").focus();
    };
    $("#ed-return").onclick = () => {
      $("#ed-confirmation").hidden = true;
      $("#ed-submit").focus();
    };
    $("#ed-final").onclick = () => submit(false);
    change(state.section, false);
    update();
    tick();
    if (state.state === "running") timer = setInterval(tick, 500);
  }
  function results() {
    const r = score(state, p, 0),
      l = score(state, p, 4);
    const advice =
      r === 4 && l === 4 && !state.help
        ? "Check your spoken and written responses, then try the other paper."
        : state.help
          ? "Try the next recording before opening the transcript."
          : r < l
            ? "Review the reading evidence before taking a fresh paper."
            : "Replay the recording. Listen for the point where the speaker changes or qualifies a claim.";
    render(
      p.title,
      top +
        `
 ${badge((state.state === "expired" ? "Time elapsed" : "Submitted") + (state.timed ? " · Timed" : " · Untimed"))}
 <div id="ed-scorebox">${scores(state, p)}</div>
 <p>${advice}</p><p class="fine">Only reading and listening use answer keys. The checkboxes record your own review.</p>
 <section class="ed-card"><h2>Evidence and corrections</h2>
 <details class="ed-answer"><summary>Revisit the reading</summary><p lang="de">${h(p.reading)}</p></details>
 ${p.questions
   .slice(0, 4)
   .map((q, i) => mark(q, state.answers[i]))
   .join("")}
 ${listenBox(p.listening)}
 ${p.questions
   .slice(4)
   .map((q, i) => mark(q, state.answers[4 + i]))
   .join("")}</section>
 ${["writing", "speaking"]
   .map(
     (
       k,
       n,
     ) => `<section class="ed-card"><h2>${titles[n + 2]} · Self-review</h2><p lang="de">${h(p[k].task)}</p>
 <p class="ed-source" lang="de">${h(state[k]) || "—"}</p>
 <details class="ed-answer"><summary>${k === "writing" ? "Compare with a model response" : "Compare with a short speaking example"}</summary><p lang="de">${h(p[k].model)}</p></details>
 ${p[k].rubric.map((rule, i) => `<label class="ed-rubric" lang="de"><input type="checkbox" data-checkpoint="${3 * n + i}" ${state.checked[3 * n + i] ? "checked" : ""}>${h(rule)}</label>`).join("")}</section>`,
   )
   .join("")}
 <div class="actions">${back}<a href="/German-Pocket-Teacher/courses/${level}/">Practise ${level} lessons</a><button id="ed-again">Retake</button></div>
 <div class="ed-card" id="ed-replace" hidden><p>Starting a fresh attempt replaces these answers and notes. Keep a copy of anything you want to save.</p><div class="actions"><button id="ed-timed">Replace · ${minutes} min</button><button id="ed-free">Replace · untimed</button></div></div>`,
    );
    bindListen(p.clip, () => {});
    $("#ed-note").textContent =
      "Replay the generated audio and compare with the transcript.";
    for (const c of $$("[data-checkpoint]"))
      c.onchange = () => {
        state.checked[Number(c.dataset.checkpoint)] = c.checked;
        save();
        $("#ed-scorebox").innerHTML = scores(state, p);
      };
    $("#ed-again").onclick = () => {
      $("#ed-replace").hidden = false;
      $("#ed-timed").focus();
    };
    $("#ed-timed").onclick = () => start(true);
    $("#ed-free").onclick = () => start(false);
  }
  window.addEventListener("pagehide", exit);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tick();
  });
  if (!state) intro();
  else if (state.state === "running") room();
  else results();
}
