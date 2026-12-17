import {
  $,
  $$,
  data,
  get,
  set,
  h,
  icon,
  params,
  shuffle,
  logEvent,
} from "./core.js";
import { speakOnSite, stopGerman } from "./voice-v182.js";
import { earTraining, linesOf } from "./ear-training.js";
import { seminarAudio, bindSeminarAudio } from "./seminar-audio.js";
import { activity, visit, check, unitLink } from "./recall.js?v=academy31";
import { base, names } from "./journey.js";
const app = $("#app"),
  root = base + "scenarios/";
const link = (u, n = 1) => root + "?id=" + u.id + (n === 2 ? "&round=2" : "");
const art = (u) =>
  `<img loading="lazy" width="360" height="245" src="${base}assets/${u.art}.webp" alt="">`;
const back = `<a class="textlink" href="${root}">← All scenarios</a>`;
const progress = (u, n) => get("scene:" + u.id + "-" + n, {}).done === true;
const listen = (key, label, slow = false) =>
  `<button data-play="${key}" ${slow ? "data-slow" : ""} class="${key === "de" && !slow ? "primary" : ""}">${icon("volume", 18)} ${label}</button>`;
function audio(r) {
  return `<div class="actions">${listen("de", "Listen")}${listen("de", "Slow", true)}</div><p class="fine sound-note" role="status">Generated German audio</p><details id="transcript"><summary>Read transcript and English</summary><p lang="de">${h(r.de)}</p><p>${h(r.en)}</p>${listen("en", "Hear English")}</details>`;
}
function bindAudio(r) {
  const tip = $(".sound-note");
  app.onclick = (e) => {
    const b = e.target.closest("[data-play]");
    if (!b) return;
    const k = b.dataset.play,
      t = k === "clue" ? linesOf(r.de)[r.clue] : r[k];
    const fail =
      "Audio unavailable. Retry or open the transcript to practise by reading.";
    if (
      !speakOnSite(t, ["en", "translation"].includes(k) ? "en" : "de", {
        slow: b.hasAttribute("data-slow"),
        onStatus: (m, s) => {
          tip.textContent = ["error", "unavailable"].includes(s)
            ? fail
            : s === "done"
              ? "Playback finished."
              : m;
          tip.dataset.state = s;
        },
      })
    )
      tip.textContent = fail;
  };
}
function directory(units, progressForRole, book) {
  const l = Object.hasOwn(names, params.get("level")) ? params.get("level") : "";
  const talk = Boolean(progressForRole);
  const { due } = activity();
  if (talk) document.title = "Role-play in German | German Pocket Teacher";
  function list(level, mode) {
    const options = [mode && "mode=talk", level && "level="+level].filter(Boolean);
    return root + (options.length ? "?" + options.join("&amp;") : "");
  }
  app.innerHTML = `<div class="pagehead"><span class="eyebrow">Real life · Pre-A1 to B2</span>
    <h1>${talk ? "Role-play in German" : "Everyday scenarios"}</h1>
    <p>${talk ? "Choose what to say, build a sentence and answer in your own words. Try both paths in each conversation." : "Listen, make a choice and reply in German. Then try again with new details."}</p></div>
    <nav aria-label="Practice mode" class="scene-modes">
      <a ${!talk ? 'aria-current="page"' : ""} href="${list(l,false)}">Listening practice</a>
      <a ${talk ? 'aria-current="page"' : ""} href="${list(l,true)}">Role-play</a>
    </nav>
    <nav class="actions scene-levels" aria-label="Choose a level">${["", ...Object.keys(names)].map((k) =>
      `<a class="button ${k === l ? "primary" : ""}" ${k === l ? 'aria-current="page"' : ""} href="${list(k,talk)}">${k || "All"}</a>`).join("")}</nav>
    ${!talk && due.length ? `<p><a href="${root}?review=1">Review ${due.length} earlier questions due now</a></p>` : ""}
    <div class="scene-grid">${units.filter(u => !l || u.level === l).map(u => {
      const a = progress(u, 1), b = progress(u, 2);
      const role = talk && progressForRole(u.id, get);
      const href = talk ? root+"?talk="+u.id+"&amp;level="+u.level : link(u, a && !b ? 2 : 1);
      const status = talk ? role.count+" of 2 paths" : (+a + +b)+" of 2";
      const label = talk ? (role.started ? "Continue" : role.count === 2 ? "Revisit" : role.count ? "Try another path" : "Start role-play") :
        a ? (b ? "Revisit" : "Continue") : b ? "Finish" : "Start";
      return `<a class="scene-card" href="${href}" data-stage="${u.level}">${art(u)}<div><span class="eyebrow">${u.level} · ${status}</span><h2>${h(u.title)}</h2><p>${h(talk ? book[u.id].role : u.task)}</p><b>${label} →</b></div></a>`;
    }).join("")}</div>`;
}
function show(el) {
  el.hidden = false;
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "nearest" });
}
function choices(opts, choose) {
  const list = $("#scene-options");
  list.innerHTML = opts
    .map(
      (o, i) =>
        `<button aria-pressed="false" data-choice="${i}">${h(o)}</button>`,
    )
    .join("");
  list.onclick = (e) => {
    const b = e.target.closest("[data-choice]");
    if (!b) return;
    for (const el of list.children) el.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-pressed", "true");
    choose(Number(b.dataset.choice));
  };
}
function run(units, u, n) {
  const r = u.rounds[n - 1],
    id = u.id + "-" + n,
    key = "scene:" + id;
  const prev = get(key, {}),
    s = {
      done: prev.done === true,
      draft: typeof prev.draft === "string" ? prev.draft.slice(0, 6000) : "",
      passed: prev.passed === true,
      compared: prev.compared === true,
    };
  const old = JSON.stringify(prev);
  let latest = old,
    assisted = false;
  function save() {
    const conflict = latest !== JSON.stringify(get(key, {}));
    const ok = !conflict && set(key, s);
    if (ok) latest = JSON.stringify(s);
    $("#scene-save").textContent = ok
      ? "Saved in this browser."
      : conflict
        ? "Another tab changed this answer. Copy your work before reloading."
        : "Storage unavailable. Copy your work before leaving.";
    return ok;
  }
  visit(id);
  document.title = u.title + " · " + u.level + " | German Pocket Teacher";
  app.innerHTML = `<article class="scene" data-stage="${u.level}"><nav>${back}<a href="${link(u, 3 - n)}">Situation ${3 - n} →</a></nav>
 <header><div><span class="eyebrow">${u.level} · Situation ${n} of 2</span><h1>${h(u.title)}</h1><p>I can ${h(u.goal)}.</p></div>${art(u)}</header>
 <section class="paper"><h2>${h(r.question)}</h2><p>${h(r.context)}</p>${audio(r)}
 <div id="scene-options" class="${u.level === "Pre-A1" ? "signs" : ""}"></div><div role="status" id="scene-feedback"></div>
 <div id="scene-help" hidden>${listen("clue", "Replay the clue")}<p><b>${h(u.focus)}</b> · ${h(u.tip)}</p></div>
 <div id="produce" hidden><h2>Your turn</h2><p>${h(r.ask)}</p>
 ${r.order ? '<p class="fine">Put the pieces in order, then say your whole answer aloud.</p><div id="pieces" class="actions" lang="de"></div><p lang="de" id="phrase" role="status"></p><button id="undo">Start again</button>' : ""}
 ${u.level !== "Pre-A1" ? `<label class="field">Your reply in German${u.id === "recommendation" ? "" : " · or say it aloud"}<textarea id="scene-draft" lang="de" maxlength="6000" rows="4"></textarea></label>` : ""}
 <div class="actions"><button class="primary" id="compare">Compare my reply</button></div>
 <div id="model" hidden><h3>One possible response</h3><p lang="de">${h(r.model)}</p><p>${h(r.translation)}</p><div class="actions">${listen("model", "Hear response")}${listen("model", "Slow", true)}${listen("translation", "English")}</div>
 <fieldset><legend>Self-check · other wording is welcome</legend>${r.criteria.map((c) => `<label><input type="checkbox"> ${h(c)}</label>`).join("")}</fieldset>
 <button id="finish" class="primary" disabled>Complete situation</button><div id="next" hidden></div></div></div>
 <p role="status" class="fine" id="scene-save"></p></section>
 <details class="paper"><summary>Study tips and preparation</summary><p>Listen for ${h(u.sound)}.</p><a href="${unitLink(u.prior)}">Review lesson ${u.prior}</a></details><div id="listen-more"></div></article>`;
  bindAudio(r);
  $("#transcript").ontoggle = (e) => {
    if (e.target.open) assisted = true;
  };
  const produce = $("#produce"),
    draft = $("#scene-draft"),
    compare = $("#compare");
  let step = 0;
  function ready() {
    compare.disabled =
      !!(r.order && step < r.order.length) ||
      (u.id === "recommendation" && !draft.value.trim());
  }
  if (draft) {
    draft.value = s.draft;
    draft.oninput = () => {
      s.draft = draft.value;
      save();
      ready();
    };
  }
  if (r.order) {
    const pieces = $("#pieces"),
      phrase = $("#phrase");
    function reset() {
      step = 0;
      phrase.textContent = "";
      ready();
      pieces.innerHTML = shuffle(r.order)
        .map((t) => `<button>${h(t)}</button>`)
        .join("");
    }
    reset();
    $("#undo").onclick = reset;
    pieces.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const built = r.order.slice(0, step).join(" ");
      if (b.textContent !== r.order[step]) {
        phrase.textContent = built + " …";
        $("#scene-save").textContent =
          "Try another piece. Replay the clue for help.";
        return;
      }
      b.disabled = true;
      step++;
      phrase.textContent = r.order.slice(0, step).join(" ");
      $("#scene-save").textContent = "";
      ready();
      (pieces.querySelector("button:enabled") || draft || compare).focus();
    };
  }
  ready();
  function reveal() {
    produce.hidden = false;
    if (!$("#listen-more").children.length && u.level !== "Pre-A1")
      earTraining(
        $("#listen-more"),
        id,
        linesOf(r.de).map((de) => ({ de })),
      );
  }
  choices(r.options, (i) => {
    const ok = i === r.answer;
    check(
      id,
      0,
      ok,
      assisted || $("#transcript").open || !$("#scene-help").hidden,
    );
    stopGerman();
    $("#scene-feedback").textContent =
      (ok ? "Correct. " : "Try again. ") + r.feedback[i];
    $("#scene-help").hidden = false;
    assisted = true;
    if (ok) {
      s.passed = true;
      save();
      reveal();
    }
    $("#scene-feedback").scrollIntoView({ block: "nearest" });
  });
  if (s.passed) {
    $("#scene-help").hidden = false;
    reveal();
  }
  compare.onclick = () => {
    s.compared = true;
    save();
    show($("#model"));
  };
  if (s.passed && s.compared) $("#model").hidden = false;
  const finish = $("#finish");
  $("#model").onchange = () =>
    (finish.disabled = !!$("#model input:not(:checked)"));
  function onward() {
    const next = $("#next"),
      other = !progress(u, 3 - n);
    const nextUnit = units[units.indexOf(u) + 1];
    next.innerHTML = `<p>Situation complete · response self-assessed.</p><a class="button primary" href="${other ? link(u, 3 - n) : nextUnit ? link(nextUnit) : root}">${other ? "Try situation " + (3 - n) : nextUnit ? "Next · " + h(nextUnit.title) : "Explore all scenarios"} →</a>`;
    next.hidden = false;
    finish.hidden = true;
  }
  finish.onclick = () => {
    s.done = true;
    const saved = save();
    if (saved) logEvent("scene:" + id);
    onward();
    if (!saved)
      $("#next p").textContent =
        "Practised but not saved. Copy any work before leaving.";
    show($("#next"));
  };
  if (s.passed && s.done) {
    for (const box of $$("#model input")) {
      box.checked = true;
      box.disabled = true;
    }
    onward();
  }
}
async function review(units) {
  const unit = params.get("unit");
  const returnLink = unit ? `<a class="textlink" href="${base}planner/">← My German plan</a>` : back;
  const pool = activity().due.filter(item=>!unit || item.id===unit),
    queue = [];
  // Mix corrections, familiar vocabulary and sentence questions.
  const groups = [
    pool.filter((x) => x.miss),
    pool.filter((x) => !x.miss && x.k === "v"),
    pool.filter((x) => !x.miss && x.k !== "v"),
  ];
  while (groups.some((a) => a.length))
    for (const g of groups) if (g.length) queue.push(g.shift());
  let index = 0;
  async function draw() {
    stopGerman();
    const entry = queue[index++];
    if (!entry) {
      app.innerHTML = `<div class="pagehead"><h1>Review caught up</h1><p>Missed questions return after ten minutes. Successful answers return on later days.</p>${returnLink}</div>`;
      return;
    }
    const { id, k, miss } = entry;
    const scene = units.find((x) => [x.id + "-1", x.id + "-2"].includes(id)),
      r = scene?.rounds[Number(id.slice(-1)) - 1];
    let q, source, seminar;
    if (r) {
      q = { prompt: r.question, options: r.options, correct: r.answer };
      source = link(scene, Number(id.slice(-1)));
    } else if (id.startsWith("C2-")) {
      const { loadDossiers } = await import("./c2-data.js?v=1");
      seminar = (await loadDossiers())[id];
      q = seminar?.questions[k];
      source = unitLink(id) + (k === "1" ? "&step=listen" : k === "2" ? "&step=phrases" : "");
    } else if (id.startsWith("C1-") || id.includes("-W")) {
      seminar = (await data("seminars"))[id];
      q = seminar?.questions[k];
      source = unitLink(id);
    } else {
      const pack = await data(
          id.startsWith("start-") ? "foundation-v16" : "lessons.v2",
        ),
        u = pack.units.find((x) => x.id === id);
      if (!u) return draw();
      source = unitLink(id);
      if (k === "v") {
        const words = u.vocabulary || u.vocab,
          w = words[entry.later % words.length];
        const options = shuffle(
          [...new Set([w.en, ...words.map((x) => x.en)])].slice(0, 3),
        );
        q = {
          prompt: "What does “" + w.de + "” mean?",
          options,
          correct: options.indexOf(w.en),
          feedback: w.de + " · " + w.en,
        };
      } else q = u.questions[k];
    }
    if (!q) return draw();
    app.innerHTML = `<div class="scene">${returnLink}<section class="paper"><span class="eyebrow">Review ${index} of ${queue.length}</span><h1>${h(q.prompt)}</h1><p>${miss ? "This question needed another try earlier." : "You studied this before. See what you remember today."}</p>${seminar ? k==="1" ? seminarAudio(q) : '<p lang="de">'+h(q.text)+'</p>' : r ? "<p>" + h(r.context) + "</p>" + audio(r) : ""}<div id="scene-options"></div><p id="scene-feedback" role="status"></p><button hidden id="next" class="primary">Continue review</button> <a href="${source}">Revisit lesson</a></section></div>`;
    app.onclick = null;
    if (seminar && k==="1") bindSeminarAudio(seminar.clip);
    if (r) bindAudio(r);
    let helped = false;
    if ($("#transcript")) $("#transcript").ontoggle = () => (helped = true);
    choices(q.options, (i) => {
      const ok = i === q.correct;
      check(id, k, ok, helped || !!$("#transcript")?.open);
      $("#scene-feedback").textContent =
        (ok ? "Correct. " : "Try again in ten minutes. ") +
        (r
          ? r.feedback[i]
          : q.reasons?.[i] || q.feedback || q.explanation || q.options[q.correct]);
      for (const b of $$("#scene-options button")) b.disabled = true;
      $("#next").hidden = false;
      $("#next").focus();
    });
    $("#next").onclick = () => draw().catch(() => location.reload());
  }
  await draw();
}
export async function scenarios() {
  const units = await data("scenarios"),
    u = units.find((x) => x.id === params.get("id"));
  if (params.has("review")) return review(units);
  const conversation = units.find(x => x.id === params.get("talk"));
  if (conversation || params.get("mode") === "talk") {
    try {
      if (!conversation) {
        const [{ roleProgress }, book] = await Promise.all([
          import("./roleplay-state.js?v=1"), data("roleplay-v1"),
        ]);
        return directory(units, roleProgress, book);
      }
      const [{ startRole }, book] = await Promise.all([
        import("./roleplay.js?v=1"), data("roleplay-v1"),
      ]);
      return startRole(conversation, book[conversation.id], root, art(conversation));
    } catch {
      app.innerHTML = '<section class="paper"><h1>Role-play could not load</h1><p>Check your connection and try again. Your saved replies are unchanged.</p><div class="actions"><button class="primary">Retry</button><a class="button" href="'+root+'">Listening practice</a></div></section>';
      $("button",app).onclick = () => location.reload();
      return;
    }
  }
  if (u) run(units, u, params.get("round") === "2" ? 2 : 1);
  else directory(units);
}
