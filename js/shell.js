import {
  $,
  $$,
  h,
  path,
  params,
  get,
  read,
  set,
  icon,
  activeLevel,
  level,
  speech,
  message,
} from "./core.js";
import { position, pauseOrResume, seek } from "./study-audio.js";
import { stopGerman } from "./voice-v182.js";
import { speakEnglish } from "./english-voice.js";
import { studySpace } from "./study-space.js?v=1";
import { initAtlasShell } from "./atlas-shell.js";
import { initWordLens } from "./atlas-wordlens.js";
import { base, journey, recentList, names, routes } from "./journey.js";
const page = path[0] || "home",
  lev = path[1]?.split("-")[0] || params.get("level");
const sections = [
  ["home", "Home", "home", ""],
  ["courses", "Courses", "book", "courses/", "lessons pre-a1 numbers sounds academy"],
  [
    "skills",
    "Practice",
    "layers",
    "skills/",
    "speaking reading listening writing grammar workshop domains mission dictation sentences patterns gym daily scenarios",
  ],
  [
    "library",
    "Vocabulary",
    "cards",
    "library/",
    "practice review notebook frequency mastery",
  ],
  ["certification", "Mock exams", "clock", "certification/", "exams"],
  ["insights", "Progress", "chart", "insights/", "planner resources"],
];
const active = sections.find(
  ([key, , , , others]) => page === key || others?.split(" ").includes(page),
);
const sub = active?.[0];
const groups = [
  [
    "Learn",
    [
      ["Courses", "courses"],
      ["Academy modules", "academy"],
      ["Start from zero", "pre-a1"],
      ["Alphabet & sounds", "sounds"],
      ["Numbers", "numbers"],
      ["Vocabulary", "library"],
      ["Grammar", "grammar"],
    ],
  ],
  [
    "Practise",
    [
      ["Flashcards", "practice"],
      ["Topic cards", "review"],
      ["Everyday scenarios", "scenarios"],
      ["Four skills", "skills"],
      ["Reading", "reading"],
      ["Listening", "listening"],
      ["Writing", "writing"],
      ["Speaking", "speaking"],
    ],
  ],
  [
    "Study tools",
    [
      ["My study plan", "planner"],
      ["Daily practice", "daily"],
      ["Notebook", "notebook"],
      ["Saved cards", "practice/?deck=saved&level=all"],
      ["My progress", "insights"],
      ["Backup & restore", "resources/#backupPanel"],
    ],
  ],
  [
    "Exams",
    [
      ["Mock exams", "certification"],
      ["Exam history", "certification/dashboard"],
      ["Preparation", "certification/roadmap"],
      ["Exam guide", "certification/guidelines"],
      ["B1 & B2 practice", "certification/advanced"],
      ["Checkpoints", "exams"],
    ],
  ],
  [
    "Academy",
    [
      ["About", "about"],
      ["Method", "method"],
      ["Resources", "resources"],
      ["All pages", "sitemap"],
      ["Contact", "contact"],
      ["Privacy", "privacy"],
      ["Terms", "terms"],
    ],
  ],
];
const extra = [
  ["Everyday topics", "domains"],
  ["Sentence search", "sentences"],
  ["Sentence patterns", "patterns"],
  ["Dictation", "dictation"],
  ["Grammar gym", "gym"],
  ["Guided missions", "mission"],
  ["Workshop", "workshop"],
  ["Word frequency", "frequency"],
  ["Pocket Plus", "plus"],
];
const anchors = (links) =>
  links
    .map(
      ([label, to]) =>
        `<a href="${base + to}${/[#?]/.test(to) ? "" : "/"}">${label}</a>`,
    )
    .join("");
const brand = `<a class="wordmark" href="${base}"><img src="${base}assets/pocket.svg" alt="" width="48" height="45"><span>German Pocket Teacher</span></a>`;
const nav = (mobile) =>
  sections
    .map(([key, label, g, to]) => {
      if (mobile && key === "skills")
        return `<button id="quick-practice" type="button" aria-haspopup="dialog" aria-controls="quick-practice-panel" ${sub===key?'aria-current="true"':""}>${icon(g,21)}${label}</button>`;
      if (!mobile && key === "skills")
        return `<button class="practice-menu ${sub === key ? "chosen" : ""}" aria-controls="practice-pop" aria-expanded="false">${label}${icon("down", 15)}</button>`;
      return `<a href="${base + to}" ${key === sub ? 'aria-current="' + (key === page && !path[1] ? "page" : "true") + '"' : ""}>${mobile ? icon(g, 21) : ""}${mobile && key === "certification" ? "Exams" : label}</a>`;
    })
    .join("");
const button = (id, label, g) =>
  `<button id="${id}" class="iconbtn" type="button" aria-label="${label}" title="${label}">${icon(g)}</button>`;
const header = document.createElement("header");
header.className = "mast";
header.innerHTML = `<div class="top">${brand}<nav aria-label="Main" class="mainnav">${nav(false)}</nav><div class="utilities">${button("atlasSearchButton", "Search academy", "search") + button("theme", "Change theme", "moon") + button("settingsButton", "Study settings", "settings") + button("menu", "All study tools", "menu")}</div></div>
 <div class="dropdown" hidden id="practice-pop"><div>${anchors(groups[1][1])}</div><div>${anchors([["Saved cards", "practice/?deck=saved&level=all"], ["My study plan", "planner"], ["Grammar", "grammar"], ...extra.slice(0, 5)])}</div></div>
 <div class="dropdown" hidden id="tools-pop">${groups
   .slice(0, 4)
   .map(([name, g]) => `<div><b>${name}</b>${anchors(g)}</div>`)
   .join("")}<div>${anchors(extra)}</div></div>
 <div class="dropdown" hidden id="settings"><b>Study settings</b>
 <div class="player" hidden role="group" aria-label="Audio player"><span role="status"></span><div class="sound-time" hidden><input type="range" aria-label="Playback position" min="0" max="1000" step="1" value="0"><span></span></div><div class="sound-actions"><button type="button" class="sound-restart" aria-label="Replay from the start">Replay</button><button type="button" class="sound-toggle">Pause</button><button class="v20-voice-stop" aria-label="Stop audio">${icon("stop", 16)} Stop</button></div></div>
 <a href="${base}courses/C1/">Advanced German · C1</a>
 <a href="${base}courses/C2/">Proficient German · C2</a>
 <label>Practice tools · A1–B2<select id="preferred">${Object.keys(names)
   .slice(1)
   .map((l) => `<option>${l}</option>`)
   .join("")}</select></label>
 <label>Daily card goal<select id="goal"><option>3</option><option>5</option><option>10</option></select></label>
 <label>Larger reading text<input id="reading" type="checkbox"></label><label>Slow playback<input id="slow" type="checkbox"></label>
 <a href="${base}resources/#backupPanel">Back up or restore progress</a>
 <p class="fine">Tap the playing button again to stop a word or pause a longer recording. Replay and seek here during playback. Audio includes synthetic speech and recorded examples.</p></div>`;
const main = $("main");
document.body.dataset.page = page;
if (page === "pre-a1") document.body.dataset.stage = "Pre-A1";
else if (Object.hasOwn(names, lev)) document.body.dataset.stage = lev;
if (main) {
  document.querySelector("[data-initial-header]")?.remove();
  main.before(header);
  const footer = document.createElement("footer");
  footer.className = "end";
  footer.innerHTML = `<div>${brand}<nav aria-label="Site directory">${groups.map(([name, g]) => `<div><b>${name}</b>${anchors(g)}</div>`).join("")}</nav><details><summary>More study tools</summary><div class="links">${anchors(extra)}</div></details><small>German Pocket Teacher · Learn German at your own pace, anywhere in the world. Your progress is saved in this browser.</small></div>`;
  document.body.append(footer);
  document.body.insertAdjacentHTML(
    "beforeend",
    `<nav class="dock" aria-label="Quick navigation">${nav(true)}</nav>`,
  );
  if (!$("#status"))
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div id="status" role="status" hidden></div>',
    );
  if (page !== "home") {
    let back = sub && page !== sub ? active[3] : "",
      label = back ? active[1] : "Home";
    if ((page === "courses" && path[1]) || page === "lessons") {
      back = "courses/";
      label = "Courses";
    }
    if (page === "lessons" && Object.hasOwn(names, lev)) {
      back = routes[lev];
      label = lev + " course";
    }
    if (page === "pre-a1" && location.search) {
      back = "pre-a1/";
      label = "Pre-A1";
    }
    if (page === "certification" && path[1]) {
      back = "certification/";
      label = "Mock exams";
    }
    if (
      page === "certification" &&
      path[2] &&
      ["roadmap", "advanced"].includes(path[1])
    ) {
      back = "certification/" + path[1] + "/";
      label = path[1] === "advanced" ? "Exam modules" : "Exam roadmap";
    }
    const line = document.createElement("nav");
    line.className = "trail";
    line.setAttribute("aria-label", "Breadcrumb");
    line.innerHTML = `<a href="${base + back}">${icon("back", 17)} ${label}</a><span>/</span><span>${h(document.title.split(/[|·]/)[0].trim())}</span><button id="recent-btn" aria-expanded="false" aria-controls="recent-pop">${icon("clock", 16)} Recent<span> lessons</span></button><div id="recent-pop" class="dropdown" hidden></div>`;
    main.before(line);
  }
}
function sync() {
  const dark = get("dark", read("gpt-dark", false)) === true;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.body.classList.toggle("reading", get("reading", false));
  const t = $("#theme");
  t.innerHTML = icon(dark ? "sun" : "moon");
  t.title = "Switch to " + (dark ? "light" : "dark") + " mode";
  t.setAttribute("aria-label", t.title);
  for (const k of ["reading", "slow"]) $("#" + k).checked = get(k, false);
  $("#goal").value = get("goal", 3);
  $("#preferred").value = activeLevel();
}
sync();
$("#theme").onclick = () => {
  set("dark", document.documentElement.dataset.theme !== "dark");
  sync();
};
for (const k of ["reading", "slow"])
  $("#" + k).onchange = (e) => {
    set(k, e.target.checked);
    sync();
  };
$("#goal").onchange = (e) => {
  if(set("goal", +e.target.value)) message("Daily goal saved.");
  else sync();
};
$("#preferred").onchange = (e) => {
  set("level", level(e.target.value));
  message("Practice level saved.");
  if (page === "home") location.reload();
};
let opened;
function close(returnFocus = false) {
  if (!opened) return;
  opened.panel.hidden = true;
  opened.toggle.setAttribute("aria-expanded", "false");
  if (returnFocus) opened.toggle.focus();
  opened = null;
}
for (const [btn, id] of [
  [".practice-menu", "practice-pop"],
  ["#settingsButton", "settings"],
  ["#menu", "tools-pop"],
  ["#recent-btn", "recent-pop"],
]) {
  const toggle = $(btn),
    panel = $("#" + id);
  if (!toggle) continue;
  toggle.setAttribute("aria-controls", id);
  toggle.setAttribute("aria-expanded", "false");
  toggle.onclick = async () => {
    const show = panel.hidden;
    close();
    if (!show) return;
    opened = { toggle, panel };
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    if (id === "recent-pop") {
      panel.textContent = "Loading lessons…";
      try {
        const { recent } = await journey();
        panel.innerHTML = recentList(recent) || "Open a lesson to see it here.";
      } catch {
        panel.textContent = "Could not load lessons.";
      }
    }
    if (!panel.hidden) {
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
  };
}
function outside(e) {
  if (
    opened &&
    !opened.panel.contains(e.target) &&
    !opened.toggle.contains(e.target)
  )
    close();
}
document.addEventListener("click", outside);
document.addEventListener("focusin", outside);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") close(true);
});
window.addEventListener("storage", (e) => {
  if (["pocket2:dark", "pocket2:reading", "pocket2:slow"].includes(e.key))
    sync();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted && ["home", "courses", "insights", "academy", "practice", "review"].includes(page))
    location.reload();
});
if (main) studySpace(page,main);
initAtlasShell();
initWordLens();
const player = $(".player");
let control, playbackError;
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest("button");
    if (b && b === owner && b.hasAttribute("data-playing")) {
      // Keep the original touch target. Switching to another speed still
      // starts the requested take, and the greeting keeps its own controls.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (position()?.duration >= 1.85) pauseOrResume();
      else stop();
      return;
    }
    if (b && !player.contains(b)) control = b;
    if (b?.matches(".rec-start,#recordStart,#cpRecord")) stop();
  },
  true,
);
const pause = $(".sound-toggle"),
  restart = $(".sound-restart"),
  bar = $(".sound-time"),
  range = $("input", bar);
const clock = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
let ticker,
  owner,
  description,
  inlinePlaying = false,
  scrubbing = false;
function updatePosition() {
  const p = position();
  if (!p) return;
  if (owner && !owner.isConnected) {
    stop();
    return;
  }
  const secs = clock(p.time) + " / " + clock(p.duration);
  bar.lastElementChild.textContent = secs;
  if (!scrubbing) {
    range.value = Math.round((p.time / p.duration) * 1000);
    range.setAttribute(
      "aria-valuetext",
      clock(p.time) + " of " + clock(p.duration),
    );
  }
}
range.onpointerdown = () => (scrubbing = true);
range.onpointercancel = () => {
  scrubbing = false;
};
range.onpointerup = () => {
  scrubbing = false;
};
range.onchange = () => {
  scrubbing = false;
  const p = position();
  if (p) seek(range.valueAsNumber * p.duration);
  updatePosition();
};
pause.onclick = () => {
  pauseOrResume();
  updatePosition();
};
restart.onclick = () => {
  seek(0);
  if (position()?.paused) pauseOrResume();
  updatePosition();
};
document.addEventListener("studyplay", (e) => {
  const { text, status, inline } = e.detail;
  const initiator = owner || control;
  if (status === "loading" || status === "stopped") {
    playbackError?.remove();
    playbackError = null;
  }
  const active = ["loading", "playing", "paused"].includes(status);
  inlinePlaying = active && inline;
  const show = active && !inline;
  if (show && status === "loading") {
    owner = control?.isConnected ? control : null;
    description = owner?.getAttribute("aria-description");
  }
  clearInterval(ticker);
  $$("[data-playing]").forEach((el) => delete el.dataset.playing);

  const p = position();
  // The full transport lives inside Study settings. Starting audio never
  // opens a panel, steals focus, or adds space below the page.
  if (!show && player.contains(document.activeElement))
    $("#settings").focus({preventScroll:true});
  player.hidden = !show;
  player.firstElementChild.textContent = show ? text : "";
  player.dataset.phase = status;
  const long = show && p?.duration >= 1.85;
  if (show && owner) {
    owner.dataset.playing = status;
    owner.setAttribute("aria-description", long
      ? (status === "paused" ? "Paused. Press to resume." : "Playing. Press to pause.")
      : (status === "loading" ? "Loading. Press to cancel." : "Playing. Press to stop."));
  }
  bar.hidden = !long;
  pause.hidden = restart.hidden = !long;
  pause.textContent = status === "paused" ? "Resume" : "Pause";
  if (show && p) {
    updatePosition();
    ticker = setInterval(updatePosition, 200);
  }
  if (!show) {
    scrubbing = false;
    if (owner) {
      if (description == null) owner.removeAttribute("aria-description");
      else owner.setAttribute("aria-description", description);
    }
    owner = null;
  }
  // Playback failures stay next to the initiating control. Deck, library
  // and lesson controls already have their own persistent status text.
  if ((status === "error" || status === "unavailable") && !inline) {
    const button = initiator?.isConnected ? initiator : null;
    if (button?.matches("[data-fc-audio],[data-word-audio],[data-course-english],#reviewPlay,#fc-slow")) return;
    playbackError?.remove();
    playbackError = document.createElement("span");
    playbackError.className = "fine playback-error";
    playbackError.setAttribute("role","status");
    playbackError.textContent = text;
    if (button) button.after(playbackError);
    else document.querySelector("main")?.prepend(playbackError);
  }
});
document.addEventListener(
  "toggle",
  (e) => {
    if (
      e.target.matches?.("details") &&
      !e.target.open &&
      owner &&
      e.target.contains(owner)
    )
      stop();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    (!player.hidden || inlinePlaying) &&
    !document.querySelector("dialog[open]")
  )
    stop();
});

function stop() {
  document.dispatchEvent(new Event("stopExample"));
  stopGerman();
  $$("audio").forEach((a) => a.pause());
  player.hidden = true;
}
$(".v20-voice-stop").onclick = stop;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-say]"),
    en = e.target.closest("[data-say-en]");
  if (b && !b.onclick)
    speech(b.dataset.say, {
      slow: b.dataset.speechPace ? b.dataset.speechPace === "slow" : undefined,
      output: b
        .closest(".dictation-listen,.v10-body,.gpt-sentence-pace")
        ?.querySelector("[data-study-playback-status]"),
    });
  if (en) {
    const out = en
      .closest(".v10-body")
      ?.querySelector("[data-study-playback-status]");
    speakEnglish(
      en.dataset.sayEn,
      out
        ? (m) => {
            out.textContent = m;
          }
        : undefined,
      get("slow", false),
    );
  }
});
window.addEventListener("pagehide", stop);
document.addEventListener(
  "play",
  (e) => {
    if (e.target instanceof HTMLMediaElement) {
      document.dispatchEvent(new Event("stopExample"));
      stopGerman(e.target);
      $$("audio")
        .filter((a) => a !== e.target)
        .forEach((a) => a.pause());
    }
  },
  true,
);
