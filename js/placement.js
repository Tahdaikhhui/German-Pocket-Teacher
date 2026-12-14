import { $, h, data, get, set, logEvent } from "./core.js";
import { journey, base, courseNames } from "./journey.js";
import {
  badge,
  campus,
  choices,
  listenBox,
  bindListen,
  mark,
  render,
} from "./evaluation.js";
import { cleanPlan } from "./planner-v20.js?v=academy31";
const order = ["A1", "A2", "B1", "B2", "C1"];
const key = "atlas:placement";
const valid = (v) => Number.isInteger(v) && v >= -1 && v < 3;
// The first band below 3/4 is a practice recommendation only.
function outcome(bank, answers) {
  const summary = [];
  for (const level of order) {
    const batch = answers.slice(summary.length * 4, summary.length * 4 + 4);
    if (batch.length < 4) break;
    const hits = batch.filter(
      (v, i) => !v.help && v.answer === bank[level][i].correct,
    ).length;
    summary.push({ level, hits });
    if (hits < 3 || level === "C1")
      return { level: level === "A1" && hits <= 1 ? "Pre-A1" : level, summary };
  }
  return null;
}
export async function place() {
  const [bank, study] = await Promise.all([data("orientation"), journey()]);
  const old = get(key, {});
  const answers =
    Array.isArray(old.answers) &&
    old.answers.length <= 20 &&
    old.answers.every(
      (r) => r && valid(r.answer) && typeof r.help === "boolean",
    )
      ? old.answers
      : [];
  const save = () => set(key, { answers, pending: help });
  let help = old.pending === true;
  const exit = `<a href="${base}courses/">Browse all levels</a>`;
  const name = "Find your level";
  function start() {
    render(
      name,
      `<section class="ed-hero">${badge("German · Pre-A1 to C1")}<h1>${name}</h1>
 <p>Read a short message, listen for a detail and solve two language problems in each round. Start at A1. Three correct answers out of four without help open the next round.</p>
 <p>Allow 3–12 minutes. Skip anything you don’t know. A transcript is available for every recording. Using it turns that task into practice.</p>
 <div class="actions"><button id="ed-begin" class="primary">Start the check →</button>${exit}</div></section>
 <section class="ed-card"><h2>Prefer a quick self-check?</h2><p>Try five everyday speaking tasks and compare your replies with examples.</p><a href="${campus}?start=1">Open the two-minute self-check →</a></section>`,
      false,
    );
    $("#ed-begin").onclick = question;
  }
  function question() {
    const n = answers.length,
      level = order[Math.floor(n / 4)],
      i = n % 4,
      q = bank[level][i];
    const txt =
      q.skill === "Listen"
        ? listenBox(q.source)
        : `<p class="ed-source" lang="de">${h(q.source)}</p>`;
    render(
      name,
      `<div class="ed-top">${badge(level + " · " + q.skill)}<span>Task ${i + 1} of 4</span></div>
 <progress value="${i + 1}" max="4" aria-label="Current round"></progress>
 <h1>${q.skill === "Listen" ? "Listen for the detail" : q.skill === "Read" ? "Read the message" : "Find the right wording"}</h1>
 <section class="ed-card">${txt}
 <form id="level-task"><div lang="${level === "A1" ? "en" : "de"}">${choices(q, i, null)}</div>
 <div class="actions"><button id="ed-confirm" class="primary" disabled>Confirm answer →</button><button type="button" id="ed-skip">I’m not sure</button></div>
 <p class="fine" role="status" id="ed-support">${help ? "Transcript used · practice only." : "Each confirmed answer is saved in this browser."}</p></form></section>
 <div class="ed-top">${exit}<button id="ed-reset">Start over</button></div>`,
    );
    if (q.clip)
      bindListen(q.clip, () => {
        help = true;
        save();
        $("#ed-support").textContent = "Transcript used · practice only.";
      });
    const form = $("#level-task");
    form.onchange = () => ($("#ed-confirm").disabled = false);
    function submit(answer) {
      answers.push({ answer, help: help || !!$(".ed-script")?.open });
      help = false;
      save();
      const result = outcome(bank, answers);
      if (!result) return question();
      logEvent("placement:" + result.level);
      set("atlas:starting-point", { level: result.level, date: Date.now() });
      report(result);
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const input = $("input:checked", form);
      if (input) submit(Number(input.value));
    };
    $("#ed-skip").onclick = () => submit(-1);
    $("#ed-reset").onclick = restart;
  }
  function restart() {
    answers.length = 0;
    help = false;
    save();
    start();
    $("#ed-begin").focus();
  }
  function report({ level, summary }) {
    const missed = [];
    const rows = summary
      .map(
        ({ level: k, hits }, j) =>
          `<details class="ed-section" ${j === summary.length - 1 ? "open" : ""}><summary>${k} · ${hits} of 4 independent answers correct</summary>${bank[
            k
          ]
            .map((q, i) => {
              const v = answers[j * 4 + i],
                u = study.all.find((u) => u.id === q.unit);
              const gap = v.answer !== q.correct || v.help;
              if (gap && u) missed.push(u);
              return `<div class="ed-detail">${badge(q.skill + (v.help ? " · Transcript used" : ""))}<p lang="de">${h(q.source)}</p>${mark(q, v.answer < 0 ? null : v.answer)}${gap && u ? `<a href="${u.url}">Practise · ${h(u.title)} →</a>` : ""}</div>`;
            })
            .join("")}</details>`,
      )
      .join("");
    const first = study.stages.find((s) => s.l === level).items;
    const focus =
      missed.find((u) => u.level === level) ||
      first.find((u) => !u.done) ||
      first[0];
    render(
      name,
      `<header class="ed-hero">${badge("Suggested starting point")}<h1>${level} · ${courseNames[level]}</h1>
 <p>${level === "Pre-A1" ? "Build confidence with sounds and short exchanges before trying A1 again." : summary.at(-1).hits >= 3 ? "You reached our highest round. Try a C1 synthesis task next." : "Start here to practise the skills you missed. Expand a question below for the explanation."}</p>
 <div class="actions"><a class="button primary" href="${focus.url}">Try ${h(focus.title)} →</a><button id="ed-plan">Use ${level} in my plan</button></div>
 <p id="ed-saved" role="status"></p></header>
 <p class="fine">This short check samples reading, listening and language use. It cannot certify a CEFR level or assess your speaking and writing. Confirm the fit by completing a lesson independently.</p>
 <h2>Your evidence</h2>${rows}
 <div class="ed-top">${exit}<button id="ed-reset">Retake check</button></div>`,
    );
    $("#ed-plan").onclick = () => {
      const p = cleanPlan(get("atlas:v20:plan", {}));
      if (set("atlas:v20:plan", { ...p, level })) {
        if (order.slice(0, 4).includes(level)) set("level", level);
        $("#ed-saved").innerHTML =
          `Plan updated. <a href="${base}planner/">View your schedule →</a>`;
      }
    };
    $("#ed-reset").onclick = restart;
  }
  const result = outcome(bank, answers);
  if (result) report(result);
  else if (answers.length || help) question();
  else start();
}
