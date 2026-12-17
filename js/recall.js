import { c2Lessons } from "./c2-index.js?v=1";
import { seminars } from "./seminar-index.js";
import { get, set, h, finished, lessonURL } from "./core.js";

const base = "/German-Pocket-Teacher/",
  day = 86400000;
const idPattern = /^(?:C[12]-\d{2}|B[12]-W[1-4]|start-\d\d|[AB][12]-\d\d|[a-z]+(?:-[a-z]+)?-[12])$/;
const valid = (n) => Number.isSafeInteger(n) && n >= 0;
export function unitLink(id) {
  if (id.startsWith("C2-")) return c2Lessons.find(x=>x.id===id)?.url || base+"courses/C2/";
  if (id.startsWith("C1-") || id.includes("-W")) return seminars.find(x=>x.id===id)?.url || base+"courses/";
  return id.startsWith("start-") ? base + "pre-a1/?unit=" + id : lessonURL(id);
}
export function recall(id) {
  const v = get("recall:" + id, {});
  const items = {};
  for (const [k, r] of Object.entries(v.items || {})) {
    if (
      !/^(?:v|\d{1,2})$/.test(k) ||
      !r ||
      ![r.total, r.correct, r.later, r.due].every(valid) ||
      r.correct > r.total ||
      r.later > r.correct
    )
      continue;
    items[k] = {
      total: r.total,
      correct: r.correct,
      later: r.later,
      due: r.due,
      miss: r.miss === true,
    };
  }
  return { viewed: valid(v.viewed) ? v.viewed : 0, items };
}
export function visit(id) {
  const v = recall(id);
  if (!v.viewed) {
    v.viewed = Date.now();
    set("recall:" + id, v);
  }
}
export function check(id, k, correct, assisted = false) {
  const now = Date.now(),
    v = recall(id),
    r = v.items[k] || { total: 0, correct: 0, later: 0, due: 0 };
  const due = r.due > 0 && now >= r.due;
  r.total++;
  if (correct) r.correct++;
  if (correct && due && !assisted) r.later++;
  // An immediate retry must never erase a pending return after a miss.
  if (!correct || assisted) {
    r.miss = true;
    r.due = now + 600000;
  } else if (!r.due || due) {
    r.miss = false;
    r.due = now + day * Math.min(14, 2 ** r.later);
  }
  v.items[k] = r;
  if (!v.viewed) v.viewed = now;
  if (!v.items.v && /^(start|[AB][12])-/.test(id))
    v.items.v = { total: 0, correct: 0, later: 0, due: now + day, miss: false };
  set("recall:" + id, v);
}
export function activity() {
  const out = { seen: 0, total: 0, correct: 0, later: 0, done: 0, due: [] };
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith("pocket2:recall:")) continue;
      const id = key.slice(15);
      if (!idPattern.test(id)) continue;
      const v = recall(id);
      if (v.viewed) out.seen++;
      if (
        id.startsWith("start-")
          ? get("foundation:done:" + id, false)
          : /^[ABC]/.test(id)
            ? finished(id)
            : get("scene:" + id, {}).done === true
      )
        out.done++;
      for (const [k, r] of Object.entries(v.items)) {
        for (const name of ["total", "correct", "later"]) out[name] += r[name];
        if (r.due && Date.now() >= r.due) out.due.push({ id, k, ...r });
      }
    }
  } catch {}
  out.due.sort((a, b) => Number(b.miss) - Number(a.miss) || a.due - b.due);
  return out;
}
export function practiceLink(level = "", stats = false) {
  const a = activity();
  return `<div class="practice-invite">${stats ? `<h2>Your learning activity</h2><p>${a.seen} lessons or situations opened · ${a.total} answers checked · ${a.correct} correct · ${a.done} units marked complete · ${a.later} correct on a later review.</p><p class="fine">Counts begin with your first visit after the update. Repeated attempts count separately. Earlier completions still count on your course page.</p>` : ""}<a href="${base}scenarios/${level ? "?level=" + level : ""}">Practise everyday scenarios${level ? " · " + level : ""}</a>${a.due.length ? `<a href="${base}scenarios/?review=1">Review ${a.due.length} due · ${a.due[0].miss ? "retry a tricky question" : "recall earlier learning"}</a>` : ""}</div>`;
}
export function learningPlan(u) {
  const p = u.plan;
  if (!p) return "";
  const [stage,ix]=u.id.split("-"),l=stage==="start"?"pre-a1":stage.toLowerCase(),n=Math.ceil(Number(ix)/(l==="pre-a1"?4:l==="a1"?7:5));
  return `<details class="lesson-plan"><summary>What you’ll practise</summary><p><b>${h(p.outcome)}</b></p><p>${p.prior ? `Build on <a href="${unitLink(p.prior)}">${h(p.priorTitle)}</a>.` : "Start with no prior German."} ${h(p.form)}</p><p><b>Listen for</b> · ${h(p.sound)}</p><p><b>Show it</b> · ${h(p.evidence)}</p>${p.scene ? `<a href="${base}scenarios/?id=${p.scene}">Try this in a new situation · ${h(p.sceneTitle)}</a>` : ""}<p><a href="${base}academy/?lab=${l}-lab-${n}">Apply this in module ${n} · sentence challenge</a></p></details>`;
}
