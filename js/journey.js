import { c2Lessons, c2Resume } from "./c2-index.js?v=1";
import {
  data,
  h,
  finished,
  get,
  set,
  activeLevel,
  lessonURL,
  icon,
  levels,
} from "./core.js";
import { c1Lessons } from "./seminar-index.js";
import { object } from "./objects.js";
export const base = "/German-Pocket-Teacher/";
export const names = {
  "Pre-A1": "Foundation",
  A1: "First steps",
  A2: "Everyday German",
  B1: "Independent German",
  B2: "Confident expression",
};
export const courseNames = {...names, C1: "Advanced German", C2: "Proficient German"};
export const routes = {
  C1: "courses/C1/",
  C2: "courses/C2/",
  "Pre-A1": "pre-a1/",
  ...Object.fromEntries(levels.map((l) => [l, "courses/" + l + "/"])),
};
export const arrow =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
export function remember(id) {
  const ids = get("atlas:recent", []).filter(
    (v) => v !== id && typeof v === "string",
  );
  set("atlas:recent", [id, ...ids].slice(0, 6));
}
export async function journey() {
  const [course, foundation] = await Promise.all([
    data("catalog.v2"),
    data("foundation-v16"),
  ]);
  const all = [
    ...foundation.units.map((u) => ({
      ...u,
      level: "Pre-A1",
      url: base + "pre-a1/?unit=" + u.id,
      done: get("foundation:done:" + u.id, false) === true,
    })),
    ...course.units.map((u) => ({
      ...u,
      url: lessonURL(u.id),
      done: finished(u.id),
    })),
    ...c1Lessons.map(u => ({...u, done:finished(u.id)})),
    ...c2Lessons.map(u => {
      const done = finished(u.id);
      return {...u, url:u.url+c2Resume(u.id,get,done), done};
    }),
  ];
  const stages = Object.keys(courseNames).map((l) => {
    const items = all.filter((u) => u.level === l);
    return {
      l,
      items,
      count: items.filter((u) => u.done).length,
      total: items.length,
    };
  });
  const history = get("atlas:recent", []);
  const complete = all.filter((u) => u.done).length;
  const pins = [
    get("last:" + activeLevel()),
    get("foundation:last-unit"),
    ...levels.map((l) => get("last:" + l)), get("last:C1"), get("last:C2"),
  ];
  const recent = [...new Set(history.length ? history : pins)]
    .map((id) => all.find((u) => u.id === id))
    .filter(Boolean);
  const current = recent[0] || all.filter((u) => u.done).at(-1);
  const offset = current ? all.indexOf(current) : 0;
  const first =
    all.slice(offset).find((u) => !u.done) ||
    all.find((u) => !u.done) ||
    all[0];
  return { all, stages, recent, complete, first, current };
}
export const meter = (n, total, title) =>
  `<progress max="${total}" value="${n}" aria-label="${h(title)} complete"></progress>`;
export const stageList = ({ stages }) =>
  `<div class="stages">${stages.map(({ l, count, total }) => `<a data-stage="${l}" class="station" href="${base + routes[l]}"><div class="artline">${object(l)}<span>${l}</span></div><strong>${courseNames[l]}</strong><div class="stage-info">${count === total ? "Completed" : count ? count + " of " + total + " complete" : total + " lessons"}${count === total ? icon("check") : arrow}</div>${meter(count, total, l)}</a>`).join("")}</div>`;
export function recentList(items) {
  return items.length
    ? `<div class="recent-list">${items.map((u) => `<a href="${u.url}"><b>${u.level}</b> ${h(u.title)} ${u.done ? icon("check") : arrow}</a>`).join("")}</div>`
    : "";
}
