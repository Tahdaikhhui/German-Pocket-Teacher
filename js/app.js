import {audioReady} from '/German-Pocket-Teacher/js/study-audio.js';
import "./shell.js?v=academy31";
import { $, path, levels, read, sectionHead, empty } from "./core.js";
const dest = $("#app"),
  page = path[0] || "home";
const routes = {
  mastery: "mastery",
  frequency: "frequency",
  academic: "academic",
  notebook: "notebook",
  "dictionary-sources": "dictionary-sources",
  home: "home-v20",
  academy: "academy",
  planner: "planner-v20",
  courses: "pathway",
  lessons: "courses",
  library: "library",
  practice: "library",
  grammar: "reference",
  sounds: "reference",
  exams: "reference",
  workshop: "reference",
  scenarios: "scenarios",
  gym: "unified",
  numbers: "unified",
  skills: "skills-v15",
  daily: "unified",
  reading: "v10",
  listening: "v10",
  writing: "v10",
  speaking: "v10",
  patterns: "v10",
  domains: "domains",
  review: "atlas",
  dictation: "atlas",
  mission: "mission",
  sentences: "sentences",
  insights: "insights",
};
const oldRoutes = {
  courses: "/German-Pocket-Teacher/courses/",
  "a1-course": "/German-Pocket-Teacher/courses/A1/",
  guided: "/German-Pocket-Teacher/courses/A2/",
  study: "/German-Pocket-Teacher/library/",
  grammar: "/German-Pocket-Teacher/grammar/",
  practice: "/German-Pocket-Teacher/practice/",
  alphabet: "/German-Pocket-Teacher/sounds/",
  premium: "/German-Pocket-Teacher/plus/",
  updates: "/German-Pocket-Teacher/plus/#signup",
  daily: "/German-Pocket-Teacher/",
  assessment: "/German-Pocket-Teacher/exams/",
  "exam-lab": "/German-Pocket-Teacher/exams/",
  "grammar-gym": "/German-Pocket-Teacher/grammar/",
  "dialogue-lab": "/German-Pocket-Teacher/workshop/",
  "practice-arena": "/German-Pocket-Teacher/workshop/",
  review: "/German-Pocket-Teacher/practice/",
  "memory-lab": "/German-Pocket-Teacher/practice/",
  diagnostic: "/German-Pocket-Teacher/exams/",
  milestones: "/German-Pocket-Teacher/courses/",
};
const hash = location.hash.slice(1);
if (page === "home" && Object.hasOwn(oldRoutes, hash))
  location.replace(oldRoutes[hash]);
function safeImport(v, depth = 0) {
  if (depth > 12) return false;
  if (v === null || typeof v === "boolean") return true;
  if (typeof v === "string") return v.length <= 16000;
  if (typeof v === "number") return Number.isFinite(v);
  if (Array.isArray(v))
    return v.length <= 10000 && v.every((x) => safeImport(x, depth + 1));
  if (typeof v === "object")
    return (
      Object.keys(v).length <= 10000 &&
      Object.entries(v).every(
        ([k, x]) =>
          !["__proto__", "constructor", "prototype"].includes(k) &&
          k.length <= 200 &&
          safeImport(x, depth + 1),
      )
    );
  return false;
}
// Dictation stores one array of checked attempts per domain.
function validDictation(key, rows) {
  if (!Array.isArray(rows) || rows.length > 100) return false;
  const domain = key.slice("pocket2:atlas:dictation:".length);
  const seen = new Set();
  for (const row of rows) {
    if (
      !row ||
      typeof row.id !== "string" ||
      !row.id.startsWith(domain + "-") ||
      !/^\d+$/.test(row.id.slice(domain.length + 1)) ||
      seen.has(row.id) ||
      typeof row.draft !== "string" ||
      row.draft.length > 400 ||
      typeof row.exact !== "boolean" ||
      !Number.isInteger(row.coverage) ||
      row.coverage < 0 || row.coverage > 100 ||
      !Number.isFinite(row.time) || row.time < 0
    ) return false;
    seen.add(row.id);
  }
  return true;
}
function resources() {
  dest.innerHTML =
    '<p><a href="/German-Pocket-Teacher/library/">Explore the study vocabulary</a> · <a href="/German-Pocket-Teacher/notebook/">My vocabulary notebook</a></p>' +
    sectionHead(
      "Free learning",
      "Resources and study guides",
      "Find detailed workbooks, printable exercises, and independent free German-learning websites. Browse without a long scroll.",
    ) +
    '<section class="paper" id="backupPanel"><h2>Your progress backup</h2><p>Move your saved learning work to another device using a private JSON file. Import adds records not already saved in this browser.</p><div class="actions"><button id="export">Download progress</button><label class="field">Import progress<input type="file" id="restore" accept=".json,application/json"></label></div><p id="backupState" role="status"></p></section>';
  const valid = (k) =>
    /^pocket2:(?:academy|recall|scene|mastery|notebook|certification|skills-v15|mission|sentences|atlas|save|note|review|lesson|lesson-answers|sound|answer-v10|event|exam|draft|gram|last|gram-reviewed|gram-draft|gym-history|gym-misses|gym-record|daily-unified|skill-draft|skill-answer|domain):[\w:-]{1,150}$/.test(
      k,
    ) ||
    /^pocket2:(?:goal|level|reading|slow|dark|audio-bundled|daily-length|voice-id|voice-approved-v192|basic-fallback|voice-legacy-backup-v182)$/.test(
      k,
    ) ||
    /^pocket2:foundation:(?:(?:answers|done|draft|typed|spoken):[a-z0-9-]{1,50}|last-unit)$/.test(
      k,
    ) ||
    /^gpt-(?:bookmarks|known|a1-done|guided-completed|daily-level|dark|sr-v1|exam-drafts|heavy-grammar-history|practice-arena-v1|memory-history-v1)$/.test(
      k,
    );
  $("#export").onclick = () => {
    try {
      const storage = {};
      for (const k of Object.keys(localStorage))
        if (valid(k)) storage[k] = read(k, null);
      const blob = new Blob(
          [
            JSON.stringify(
              { app: "german-pocket-teacher", schema: 3, storage },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        ),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "german-pocket-teacher-progress.json";
      const status=$("#backupState");
      a.textContent="Save the backup again";
      status.replaceChildren("Backup created. ",a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        if (a.isConnected) status.textContent="Select Download progress for a fresh copy.";
      }, 60000);
    } catch {
      $("#backupState").textContent = "Progress storage is unavailable.";
    }
  };
  $("#restore").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const added = new Map();
    try {
      if (f.size > 24e6) throw Error();
      const d = JSON.parse(await f.text());
      if (
        d.app !== "german-pocket-teacher" ||
        ![2, 3].includes(d.schema) ||
        !d.storage ||
        typeof d.storage !== "object" ||
        Array.isArray(d.storage)
      )
        throw Error();
      for (const [k, v] of Object.entries(d.storage)) {
        if(k.startsWith("pocket2:academy:") &&
           (!/^pocket2:academy:lab:(?:pre-a1|[ab][12])-lab-[1-5]$/.test(k) ||
            !v || typeof v!=="object" || Array.isArray(v) ||
            !Object.entries(v).every(([field,value])=>field==="draft"?typeof value==="string"&&value.length<=2000:
              ["reviewed","miss","orderMiss"].includes(field)&&typeof value==="boolean") ||
            (v.reviewed&&!v.draft?.trim())))continue;
        if(k.startsWith("pocket2:scene:") &&
           (!/^pocket2:scene:[a-z-]{1,40}-[12]$/.test(k) || !v || typeof v.draft!=="string" || v.draft.length>6000 ||
            !["passed","compared","done"].every(f=>typeof v[f]==="boolean") || (v.done&&(!v.passed||!v.compared))))continue;
        if(k.startsWith("pocket2:recall:") &&
           (!v || !Number.isSafeInteger(v.viewed) || !v.items || Array.isArray(v.items) || typeof v.items!=="object" ||
            Object.keys(v.items).length>100))continue;
        if (!valid(k) || localStorage.getItem(k) !== null) continue;
        if (
          ["pocket2:dark", "pocket2:slow", "pocket2:reading"].includes(k) &&
          typeof v !== "boolean"
        )
          continue;
        if (k === "pocket2:goal" && ![3, 5, 10].includes(v)) continue;
        if (k === "pocket2:level" && !levels.includes(v)) continue;
        if (
          k === "pocket2:voice-id" &&
          (typeof v !== "string" || v.length > 300)
        )
          continue;
        if (
          [
            "pocket2:basic-fallback",
            "pocket2:voice-legacy-backup-v182",
          ].includes(k) &&
          typeof v !== "boolean"
        )
          continue;
        if (
          k.startsWith("pocket2:note:") ||
          k.startsWith("pocket2:draft:") ||
          k.startsWith("pocket2:skill-draft:") ||
          k.startsWith("pocket2:gram-draft:") ||
          k.startsWith("pocket2:foundation:draft:") ||
          k.startsWith("pocket2:foundation:typed:") ||
          /^pocket2:domain:[\w-]+:draft$/.test(k)
        ) {
          if (typeof v !== "string" || v.length > 16000) continue;
        }
        if (
          k === "pocket2:atlas:recent" &&
          (!Array.isArray(v) ||
            v.some(
              (id) =>
                typeof id !== "string" ||
                !/^(?:start|[AB][12]|C[12])-\d{2}$/.test(id),
            ))
        )
          continue;
        if (k.startsWith("pocket2:atlas:dictation:") && !validDictation(k, v))
          continue;
        if (!safeImport(v)) continue;
        const raw = JSON.stringify(v);
        if (raw.length > 5e6) continue;
        localStorage.setItem(k, raw);
        added.set(k,raw);
      }
      if ([...added.keys()].some((k) => /^gpt-(bookmarks|known|sr-v1)/.test(k)))
        localStorage.removeItem("pocket2:migrated-items");
      $("#backupState").textContent = added.size + " missing records added.";
    } catch {
      for (const [k,value] of added) {
        try { if(localStorage.getItem(k)===value)localStorage.removeItem(k) }
        catch { $("#backupState").textContent="Import interrupted. Check the records in this browser before trying again.";return }
      }
      $("#backupState").textContent =
        "Could not import this file. Choose a German Pocket Teacher progress backup.";
    }
    e.target.value = "";
  };
}
function plus() {
  const form = $("#signup");
  if (!form) return;
  const notice = document.createElement("p");
  notice.className = "genesis-status";
  notice.textContent =
    "Membership is not open yet. All current study and mock examinations remain free; no personal information is being collected.";
  form.replaceWith(notice);
}
async function load() {
  await audioReady;

  try {
    if (page === "pre-a1") {
      const view = await import("./foundation.js?v=academy31");
      await view.foundation();
    } else if (Object.hasOwn(routes, page)) {
      const view = await import("./" + routes[page] + ".js?v=academy31");
      await view[
        page === "home"
          ? "academyHome"
          : page === "dictionary-sources"
            ? "dictionarySources"
            : page
      ]();
    } else if (page === "resources") {
      resources();
      try {
        await (await import("./unified.js?v=academy31")).resources();
      } catch {
        dest.insertAdjacentHTML("beforeend", '<p role="status">The study guides are unavailable. You can still back up and restore progress.</p><button id="retryGuides">Retry study guides</button>');
        $("#retryGuides").onclick=()=>location.reload();
      }
    } else if (page === "plus") plus();
    if (hash && (page !== "home" || !Object.hasOwn(oldRoutes, hash)))
      document.getElementById(hash)?.scrollIntoView();
  } catch (e) {
    console.error(e);
    dest.innerHTML =
      empty(
        "Study content could not load",
        "Check your connection and open the site through a web server.",
        "/German-Pocket-Teacher/",
        "Study desk",
      ) + '<button id="reload">Try again</button>';
    $("#reload").onclick = () => location.reload();
  }
}
load();
