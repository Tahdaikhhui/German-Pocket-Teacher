import { h, get, localDay, icon } from "./core.js";
import { activity } from "./recall.js?v=academy31";
import { base, names, arrow } from "./journey.js";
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
    hasCoach = keys.some(k => k.startsWith("skills-v15:coach:")),
    p = get("atlas:v20:plan", {}),
    u = suggested(study),
    known =
      hasCoach ||
      study.current ||
      Object.hasOwn(names, get("level")) ||
      study.complete ||
      a.total ||
      keys.some((k) => /^(event|review|answer-v10|academy):/.test(k)) ||
      Object.hasOwn(names, p.level);
  if (!known)
    return `<section class="desk31 start31" aria-label="Find your starting point"><div>${icon("map", 22)}<div><b>Where should I begin?</b><small>Start with sounds, choose a level or try a short self-check.</small></div></div><div class="actions"><a href="${campus}?start=1">Find my level ${arrow}</a><a href="${campus}">Browse 31 modules ${arrow}</a></div></section>`;
  // Keep the optional reminder out of the homepage loading path. The desk
  // is mounted synchronously before this dynamic import can resolve.
  if (hasCoach) {
    import("./coach-schedule.js?v=1").then(({ nextLevel }) => {
      const link = document.querySelector("[data-coach-due]");
      const level = nextLevel(keys, get, Date.now());
      if (!level || !link) return;
      link.href = base + "listening/?level=" + level + "&coach=1";
      link.prepend(level + " listening due ");
      link.hidden = false;
    }).catch(() => { /* Progress and Studio remain available independently. */ });
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return keys.some((k) => k.startsWith("event:" + localDay(d) + ":"));
  });
  const words = keys.filter(
    (k) =>
      k.startsWith("review:") &&
      get(k, {}).box &&
      Number.isFinite(get(k, {})?.due) &&
      get(k, {}).due <= Date.now(),
  ).length;
  const due = words + a.due.length,
    mins = [10, 15, 20, 30, 45, 60].includes(p.minutes) ? p.minutes : null;
  const reason =
    study.recent.some((x) => x.id === u.id) && !u.done
      ? "Continue the lesson you opened."
      : u.done
        ? "Revisit a completed lesson."
        : p.level === u.level
          ? "Next unfinished lesson in your plan."
          : "Next unfinished lesson on your path.";
  const l = u.level;
  return `<section class="desk31 day31" aria-label="Your study day"><div><span class="cap31">Today${mins ? " · " + mins + " min plan" : ""}</span><b>${h(u.title)}</b><small>${reason}</small><a href="${l.startsWith("C")?base+"courses/"+l+"/":campus+"?level="+l}">${l} modules ${arrow}</a></div>
 <div><span class="cap31">Last 7 days</span><b>${days.filter(Boolean).length} active days · ${study.complete} lessons complete</b><div class="week31" aria-hidden="true">${days.map((x) => `<i class="${x ? "active" : ""}"></i>`).join("")} </div><a href="${base}insights/">My progress ${arrow}</a></div>
 <div><span class="cap31">From memory</span><b>${due ? due + " due for review" : "Review and practise"}</b><small>${a.later} correct on a later review</small><a href="${campus}?review=1">Mistake notebook ${arrow}</a><a data-coach-due hidden>${arrow}</a></div></section>`;
}
