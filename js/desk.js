import { cleanPlan, studySteps } from "./planner-v20.js?v=academy31";
import { applicationStats } from "./application.js";
import { h, get, set, localDay, icon, finished } from "./core.js";
import { activity } from "./recall.js?v=academy31";
import { base, arrow } from "./journey.js";
export const campus = base + "academy/";
export const exams = (l) =>
  base +
  (l.startsWith("B") ? "certification/advanced/" : "certification/") +
  "?level=" +
  l;
export function records() {
  const keys = [];
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith("pocket2:")) keys.push(key.slice(8));
  } catch {}
  return keys;
}
export function suggested(study) {
  const p = get("atlas:v20:plan", {}),
    stage = study.stages.find(
      (x) => x.l === (p.level || (!study.current && get("level"))),
    );
  if (!stage) return study.first;
  return (
    study.recent.find((x) => x.level === stage.l && !x.done) ||
    stage.items.find((x) => !x.done) ||
    stage.items[0]
  );
}
export function desk(study) {
  const a = activity(),
    keys = records(),
    u = suggested(study),
    p = cleanPlan(get("atlas:v20:plan", {}), u.level);
  const point = get("atlas:starting-point", {});
  const recommended = study.stages.find((s) => s.l === point.level);
  if (
    !study.current &&
    !get("level") &&
    !study.complete &&
    !a.total &&
    !get("atlas:v20:plan") &&
    !recommended &&
    !keys.some((k) => /^(event|review|answer-v10|academy):/.test(k))
  )
    return `<section class="desk31 start31" aria-label="Find your starting point"><div>${icon("map", 22)}<div><b>Where should I begin?</b><small>Try a few questions in German and get a starting lesson.</small></div></div>
 <div class="actions"><a href="${campus}?place=1">Find my level ${arrow}</a><a href="${campus}">Browse 31 modules ${arrow}</a></div></section>`;
  const active = new Set(
    keys.filter((k) => k.startsWith("event:")).map((k) => k.split(":")[1]),
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return {
      day: d.toLocaleDateString("en", { weekday: "short" }),
      on: active.has(localDay(d)),
    };
  });
  const due =
    a.due.length +
    applicationStats().due.length +
    keys.filter((k) => {
      if (!k.startsWith("review:")) return false;
      const row = get(k, {});
      return row.box && Number.isFinite(row.due) && row.due <= Date.now();
    }).length;
  const stage = study.stages.find((s) => s.l === p.level);
  const stagePath =
    base + (p.level === "Pre-A1" ? "pre-a1/" : "courses/" + p.level + "/");
  const steps = studySteps(p, study.all, study.stages[0].items, get, finished);
  const stamp = localDay(),
    key = "atlas:v20:check:" + stamp,
    sig = [p.level, p.goal, p.minutes].join("|");
  const marks = get(key, {}),
    checked = marks.sig === sig && Array.isArray(marks.ids) ? marks.ids : [];

  const tasks = steps.map((s) => {
    if (s.id === "lesson") return { ...s, url: u.url, title: u.title };
    if (s.id === "recall" && due)
      return {
        ...s,
        url: campus + "?review=1",
        title: due + " due for review",
      };

    return s;
  });
  return `<section class="desk31 day31 daily-board" aria-label="Your study day" data-key="${key}" data-sig="${h(sig)}">
 <div class="daily-plan"><div class="daily-head"><h2>Today’s plan</h2><a href="${base}planner/">${p.minutes} min · Edit ${icon("settings", 16)}</a></div>
 <div class="daily-items">${tasks.map((s) => `<div><input type="checkbox" name="daily-step" value="${s.id}" aria-label="Mark ${h(s.title)} done for today" ${checked.includes(s.id) ? "checked" : ""}><a href="${h(s.url)}">${h(s.title)}</a><small>${s.minutes} min ${arrow}</small></div>`).join("")}</div>
 <small role="status" id="daily-status"></small></div>
 <div class="daily-week"><div class="daily-head"><h2>Last 7 days</h2><span>${days.filter((d) => d.on).length} active</span></div>
 <div class="daily-days">${days.map(({ day, on }) => `<div class="${on ? "day-active" : ""}"><span>${day}</span><b title="${on ? "Active" : "No activity"}">${on ? "✓" : "·"}</b></div>`).join("")}</div>
 <a href="${base}insights/">My progress ${arrow}</a></div>
 <div class="daily-focus"><div class="daily-head"><span>${p.level} · My course</span><div class="daily-ring" style="--progress:${Math.round((stage.count / stage.total) * 100)}%">${Math.round((stage.count / stage.total) * 100)}%</div></div>
 <a href="${stagePath}">${stage.count} of ${stage.total} lessons complete ${arrow}</a>
 <a href="${campus}?review=1">Mistake notebook${due ? " · " + due + " due" : ""} ${arrow}</a>
 <a href="${campus}?place=1">${recommended ? "Placement · " + recommended.l : "Find my level"} ${arrow}</a></div></section>`;
}

export function bindDay() {
  const panel = document.querySelector(".daily-board");
  if (!panel) return;
  const status = document.querySelector("#daily-status");
  const ids = () =>
    Array.from(panel.querySelectorAll("input:checked"), (x) => x.value);
  const update = () =>
    (status.textContent = ids().length + " / 3 study tasks done today");
  panel.onchange = (e) => {
    if (localDay() !== panel.dataset.key.slice(-10)) {
      location.reload();
      return;
    }
    if (set(panel.dataset.key, { sig: panel.dataset.sig, ids: ids() }))
      update();
    else {
      e.target.checked = !e.target.checked;
      status.textContent = "Could not save this checkmark.";
    }
  };
  update();
}
