import {practiceLink} from './recall.js?v=academy31';
import {
  h,
  $,
  get,
  set,
  level,
  levelGoals,
  path,
  levelTabs,
  courseURL,
  data,
  icon,
  sectionHead,
} from "./core.js";
import {
  journey,
  stageList,
  base,
  arrow,
  meter,
  names,
  recentList,
} from "./journey.js";
import { object } from "./objects.js";
export async function courses() {
  if (path[1] === "C2") return (await import("./c2.js?v=1")).openC2();
  if (path[1] === "C1" || (["B1","B2"].includes(path[1]) && new URLSearchParams(location.search).has("workshop"))) {
    return (await import("./seminars.js")).openSeminars(path[1]);
  }
  const study = await journey(),
    l = level(path[1]),
    el = $("#app");
  if (!path[1]) {
    el.innerHTML =
      sectionHead(
        "Pre-A1 – C2",
        "Choose your level",
        "Start with letters and sounds or pick up at a familiar level. Every lesson is open to you.",
      ) +
      stageList(study) + `<div class="practice-invite"><a href="${base}academy/">Browse academy modules</a><a href="${base}academy/?start=1">Find my level</a></div>` + practiceLink() +
      `<div class="twocol"><section class="paper"><h2>Where should I start?</h2>
   <p>Try a short checkpoint. Use the feedback on your reading, listening, writing and speaking to choose what to practise.</p>
   <div class="actions"><a class="button primary" href="${base}exams/">Take a checkpoint</a><a href="${base}certification/">A1 & A2 mock exams</a></div></section>
   <section class="paper"><h2>${study.recent.length ? "Recent lessons" : "Foundation and practice"}</h2>${
     recentList(study.recent) ||
     `<p>Hear German sounds, try counting or build a study routine.</p><div class="actions">${[
       ["pre-a1", "Pre-A1"],
       ["sounds", "Alphabet"],
       ["numbers", "Numbers"],
       ["gym", "Grammar gym"],
       ["daily", "Daily plan"],
     ]
       .map(([p, t]) => `<a class="button" href="${base + p}/">${t}</a>`)
       .join("")}</div>`
   }</section></div>`;
    return;
  }
  set("level", l);
  const { items, count, total } = study.stages.find((x) => x.l === l);
  const next =
    items.find((u) => u.id === get("last:" + l) && !u.done) ||
    items.find((u) => !u.done) ||
    items[0];
  const focus = {
    A1: "Meeting people",
    A2: "Out and about",
    B1: "Making your case",
    B2: "Work and study",
  };
  const skills = ["reading", "listening", "speaking", "writing"];
  const packs = await Promise.all(skills.map((k) => data(k + "-v10")));
  el.innerHTML = `<section class="route-head"><div>${object(l)}<div><span class="eyebrow">${l} · ${focus[l]}</span><h1>${names[l]}</h1><p>${levelGoals[l]}</p></div></div>
 <div class="jump"><b>${count} of ${total} lessons complete</b>${meter(count, total, l)}<a class="button primary" href="${next.url}">${count === total ? "Review" : count ? "Continue" : "Start"} lesson ${next.id.split("-")[1]} ${arrow}</a></div></section>
 ${levelTabs(l, courseURL)}
 ${l.startsWith("B")?`<div class="practice-invite"><a href="${base}courses/${l}/?workshop=all">Four new ${l} workshops · read, listen and respond ${arrow}</a>${l==="B2"?`<a href="${base}courses/C1/">Continue to C1 ${arrow}</a>`:""}</div>`:""}
 <div class="practice-invite"><a href="${base}academy/?level=${l}">${l} modules and challenges ${arrow}</a></div>${practiceLink(l)}
 <div class="course-layout"><div><div class="sectionline"><h2>Guided lessons</h2><label class="field"><input id="findLesson" type="search" placeholder="Find a lesson" aria-label="Find a lesson"></label></div><div id="sequence"></div></div>
 <aside><section class="paper"><h2>Skill practice</h2>${skills
   .map((k, i) => {
     const units = packs[i].items.filter((x) => x.level === l);
     const n = units.filter((u) => get("lesson:v10:" + u.id, false)).length;
     return `<a class="skill-line" href="${base + k}/?level=${l}">${icon(["book", "headphones", "sound", "pen"][i])} ${k} <small>${n} / ${units.length}</small>${arrow}</a>`;
   })
   .join("")}</section><section class="paper"><h2>Explore ${l}</h2>${[
   ["library", "Vocabulary"],
   ["grammar", "Grammar"],
   ["domains", "Everyday topics"],
   ["exams", "Checkpoint"],
   [
     l.startsWith("A") ? "certification" : "certification/advanced",
     l.startsWith("A") ? "Mock exams" : "Exam modules",
   ],
 ]
   .map(
     ([r, t]) =>
       `<a class="skill-line" href="${base + r}/?level=${l}">${t} ${arrow}</a>`,
   )
   .join("")}</section></aside></div>`;
  function show() {
    const q = $("#findLesson").value.toLowerCase().trim();
    const matches = items.filter((u) =>
      (u.title + " " + u.id + " " + u.goal).toLowerCase().includes(q),
    );
    $("#sequence").innerHTML =
      matches
        .map(
          (u) =>
            `<a class="pathrow ${u === next ? "upnext" : ""}" href="${u.url}"><span class="stepnum">${u.done ? icon("check") : u.id.slice(-2)}</span><div><b>${h(u.title)}</b><small>${h(u.goal)}</small></div><small>${u.done ? "Completed" : u.minutes + " min"}</small>${arrow}</a>`,
        )
        .join("") || '<p role="status">No lessons match this search.</p>';
  }
  $("#findLesson").oninput = show;
  show();
}
