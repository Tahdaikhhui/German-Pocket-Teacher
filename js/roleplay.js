import { $, $$, h, icon, logEvent, norm, set, shuffle } from "./core.js";
import { playStudyClip, stopStudyAudio } from "./study-audio.js";
import { roleKey, blankPath, freshRole, validRole } from "./roleplay-state.js?v=1";

// Look for whole words or phrases, allowing common German keyboard substitutions.
// These clues cannot establish correctness, negation, grammar or pronunciation.
const tokens = text => " " + norm(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
function cues(path, text) {
  const phrase = tokens(text);
  const missing = path.checks.filter(c => !c.words.some(w => phrase.includes(tokens(w))));
  return `<section class="rp-cues"><h3>Things to check</h3>
    <p>${missing.length ? "I couldn’t spot every detail. Check your wording against these cues." :
      "I found words for each detail. Check the meaning and word order yourself."}</p>
    ${missing.length ? `<ul>${missing.map(c => `<li>${h(c.cue)}</li>`).join("")}</ul>` : ""}
    <small>This checks keywords only. Other ways of saying it can work.</small></section>`;
}

function bubble(who, text, mine = false) {
  return `<div class="rp-line${mine ? " rp-mine" : ""}"><strong>${h(who)}</strong>
    <p lang="de">${h(text)}</p></div>`;
}
const english = text => `<details class="rp-help"><summary>English</summary><p>${h(text)}</p></details>`;

export function startRole(unit, book, root, art) {
  const key = roleKey(unit.id), opening = unit.rounds[0], app = $("#app");
  const storageKey = "pocket2:" + key;
  const unavailable = "This browser couldn’t save your work. Copy your reply before leaving.";
  const changed = "This conversation changed in another tab. Copy your reply and reload to see the saved version.";
  let state = freshRole(), snapshot, warning = "";
  try {
    snapshot = localStorage.getItem(storageKey);
    if (snapshot !== null) {
      const saved = JSON.parse(snapshot);
      if (validRole(saved) && saved.paths.every((p,i) =>
          p.picks.every(n => n < book.paths[i].parts.length))) state = saved;
      else warning = "This saved conversation could not be read. It will stay untouched. Copy your reply before leaving.";
    }
  } catch {
    warning = unavailable;
  }

  function save() {
    if (!warning) {
      try {
        if (localStorage.getItem(storageKey) !== snapshot) warning = changed;
        else if (set(key, state)) snapshot = JSON.stringify(state);
        else warning = unavailable;
      } catch { warning = unavailable; }
    }
    const status = $("#rp-warning");
    if (status && warning) status.textContent = warning;
    return !warning;
  }

  const list = root + "?mode=talk&amp;level=" + unit.level;
  document.title = unit.title + " · German role-play | German Pocket Teacher";
  app.innerHTML = `<article class="roleplay" data-stage="${unit.level}">
    <nav aria-label="Conversation"><a href="${list}">← Role-plays</a>
      <a href="${root}?id=${unit.id}">Listening practice</a></nav>
    <header>${art}<div><span class="eyebrow">${unit.level} · Role-play</span>
      <h1>${h(unit.title)}</h1></div></header>
    <p class="rp-role">${h(book.role)}</p>
    <p id="rp-warning" role="alert">${h(warning)}</p>
    <section id="rp-turn"></section>
  </article>`;
  const turn = $("#rp-turn");
  const menu = shuffle([0, 1, 2]);
  const lines = [...book.paths, book.trap];
  const count = () => state.paths.filter(p => p.last.trim()).length;
  let showHints = !count();
  const audio = `<div class="rp-audio">
      <button data-speed="normal">${icon("volume",18)} Listen</button>
      <button data-speed="slow">Slow</button>
      <small id="rp-audio-state" role="status">Generated audio</small></div>`;
  function bindAudio() {
    const status = $("#rp-audio-state");
    let current = null;
    for (const b of $$("[data-speed]", turn)) {
      b.onclick = () => {
        if (current === b) return stopStudyAudio();
        stopStudyAudio();
        const label = b.innerHTML;
        const report = (msg, phase) => {
          const busy = ["loading", "playing", "paused"].includes(phase);
          current = busy ? b : null;
          b.innerHTML = busy ? icon("stop", 16) + " Stop" : label;
          status.dataset.state = phase;
          status.textContent = phase === "error" ? "Audio unavailable. Read the line or try again." :
            phase === "done" ? "Finished" : phase === "stopped" ? "Stopped" : msg;
        };
        if (!playStudyClip(opening.de, "de", {
          slow: b.dataset.speed === "slow", inline: true, onStatus: report,
        })) report("", "error");
      };
    }
    const history = $("#rp-history");
    if (history) history.ontoggle = () => {
      if (!history.open && current) stopStudyAudio();
    };
  }

  function present(step, title, content, focus) {
    stopStudyAudio();
    turn.innerHTML = `<div class="rp-step">
      <span>${step === 4 ? "Path complete" : "Turn " + step + " of 3"}</span>
      <span aria-hidden="true">${[1,2,3].map(i => `<i class="${step >= i ? "filled" : ""}"></i>`).join("")}</span>
      <span>${count()} of 2 paths</span></div>
      <h2 tabindex="-1">${title}</h2>${content}`;
    if ($("#rp-audio-state")) bindAudio();
    if ($("#rp-back")) $("#rp-back").onclick = () => {
      state.active = -1;
      save();
      draw();
    };
    if (focus) {
      $("h2",turn).focus({preventScroll:true});
      turn.scrollIntoView({block:"start"});
    }
  }
  function choose(focus) {
    present(1, "What would you say?", `
      ${bubble("Opening",opening.de)}${audio}
      <button id="rp-hints" aria-expanded="${showHints}" aria-controls="rp-english">${showHints ? "Hide English" : "Show English"}</button>
      <p id="rp-english" ${showHints ? "" : "hidden"}>${h(opening.en)}</p>
      <div class="rp-choices">
        ${menu.map(i => {
          const p = state.paths[i];
          return `<button data-route="${i}"><span lang="de">${h(lines[i].line)}</span>
            <small ${showHints ? "" : "hidden"}>${h(lines[i].meaning)}</small>
            ${p?.last ? "<em>Practised</em>" : ""}</button>`;
        }).join("")}
      </div><p id="rp-feedback" role="status"></p>
      <small>Two replies lead to different conversations. The follow-ups are in writing.</small>`, focus);
    $("#rp-hints").onclick = e => {
      showHints = !showHints;
      e.currentTarget.setAttribute("aria-expanded", String(showHints));
      e.currentTarget.textContent = showHints ? "Hide English" : "Show English";
      for (const el of $$("#rp-english, .rp-choices small",turn)) el.hidden = !showHints;
    };
    for (const b of $$("[data-route]",turn)) b.onclick = () => {
      const i = Number(b.dataset.route);
      if (i === 2) {
        $("#rp-feedback").textContent = book.trap.why + " Try another reply.";
        b.setAttribute("aria-describedby", "rp-feedback");
        b.after($("#rp-feedback"));
        $("#rp-feedback").scrollIntoView({block:"nearest"});
        return;
      }
      state.active = i;
      save();
      draw();
    };
  }
const back = '<button id="rp-back">Change opening reply</button>';
  function history(path, built) {
    return `<details id="rp-history"><summary>Earlier lines</summary>
      ${bubble("Opening",opening.de)}${audio}
      ${built ? bubble("You",path.line,true) + bubble(book.partner,path.reply) : ""}
      </details>`;
  }
  function build(path, row, focus) {
    const order = shuffle(path.parts.map((_,i) => i));
    if (order.every((n,i) => n===i)) order.reverse();
    present(2, "Build your reply", `
      ${history(path,false)}${bubble("You",path.line,true)}${bubble(book.partner,path.reply)}
      ${english(path.en)}
      <p>Tap the pieces in order. Say the line aloud.</p>
      <div class="rp-output" role="status" lang="de"></div>
      <div class="rp-pieces">${order.map(n =>
        `<button lang="de" data-part="${n}">${h(path.parts[n])}</button>`).join("")}</div>
      <div class="rp-actions"><button id="rp-undo">Undo</button><button id="rp-check" class="primary">Check order</button></div>
      <p id="rp-feedback" role="status"></p>
      <details><summary>Hint</summary><p>${h(path.gloss)}</p><p>${h(path.tip)}</p></details>${back}`, focus);
    const pieces = $$("[data-part]",turn);
    function update() {
      $(".rp-output",turn).textContent = row.picks.map(n => path.parts[n]).join(" ");
      $("#rp-undo").disabled = !row.picks.length;
      for (const b of pieces) b.setAttribute("aria-disabled", String(row.picks.includes(+b.dataset.part)));
      $("#rp-feedback").textContent = "";
    }
    for (const b of pieces) b.onclick = () => {
      const n = +b.dataset.part;
      if (row.picks.includes(n)) return;
      row.picks.push(n);
      update();
      save();
    };
    $("#rp-undo").onclick = () => {
      row.picks.pop();
      update();
      save();
    };
    $("#rp-check").onclick = () => {
      if (row.picks.length !== path.parts.length) {
        $("#rp-feedback").textContent = "Use each piece once. The lighter pieces are already in your reply.";
      } else if (!row.picks.every((n,i) => i===n)) {
        const first = row.picks.findIndex((n,i) => i!==n);
        $("#rp-feedback").textContent = "For this example, check piece " + (first+1) + ". " + path.tip + " Undo to change the order.";
      } else {
        row.stage = "write";
        save();
        draw();
      }
    };
    update();
  }
  function compose(path, row, focus) {
    present(3, "Reply in your own words", `${history(path,true)}
      ${bubble("You",path.parts.join(" "),true)}${bubble(book.partner,path.ask)}
      ${english(path.translation)}
      <label for="rp-draft">${h(path.task)}</label>
      <textarea id="rp-draft" lang="de" rows="4" maxlength="2000"></textarea>
      <small id="rp-save">${warning ? "" : row.draft ? "Draft saved on this device." : "Your draft stays in this browser."}</small>
      <p id="rp-feedback" role="status"></p>
      <div class="rp-actions"><button class="primary" id="rp-compare">Compare my reply</button></div>
      <details><summary>Need a starting point?</summary><p>${h(path.checks[0].cue)}</p>
        <p lang="de">${h(path.model.split(" ").slice(0,Math.min(3, path.model.split(" ").length-1)).join(" "))} …</p></details>
      ${row.last ? `<details><summary>Your last reply</summary><p lang="de">${h(row.last)}</p></details>` : ""}${back}`, focus);
    const box = $("#rp-draft");
    box.value = row.draft;
    box.oninput = () => {
      row.draft = box.value;
      $("#rp-save").textContent = save() ? "Draft saved on this device." : "";
      $("#rp-feedback").textContent = "";
    };
    $("#rp-compare").onclick = () => {
      row.draft = box.value;
      if (!/[\p{L}\p{N}]/u.test(row.draft)) {
        $("#rp-feedback").textContent = "Write a reply first. Open the hint if you need a starting point.";
        box.focus();
        return;
      }
      row.stage = "compare";
      save();
      draw();
    };
  }
  function compare(path, row, focus) {
    present(3, "Compare your reply", `${bubble(book.partner,path.ask)}
      <p>${h(path.task)}</p>${bubble("You",row.draft,true)}${cues(path,row.draft)}
      ${bubble("One possible reply",path.model)}<p>${h(path.english)}</p>
      <p class="rp-note">${h(path.note)}</p>
      <p>Did your reply cover the request? Say your version aloud, then mark this path practised.</p>
      <div class="rp-actions"><button id="rp-edit">Edit reply</button>
        <button id="rp-finish" class="primary">Mark practised</button></div>
      <small>Self-review only. No speech or language score.</small>`, focus);
    $("#rp-edit").onclick = () => {
      row.stage = "write";
      save();
      draw();
      $("#rp-draft").focus();
    };
    $("#rp-finish").onclick = () => {
      row.last = row.draft;
      row.stage = "end";
      if (save()) logEvent("roleplay:" + unit.id + ":" + state.active);
      showHints = false;
      draw();
    };
  }
  function finish(path, row, focus) {
    present(4, count()===2 ? "You’ve tried both paths" : "You’ve practised one path", `
      ${bubble("Your reply",row.last,true)}${bubble("A possible ending",path.end)}
      <p>${count()===2 ? "Try saying your replies aloud without reading them." :
        "Choose another opening reply to see how the conversation changes. English is now hidden until you ask for it."}</p>
      <div class="rp-actions">
        <button class="primary" id="rp-back">${count()===2 ? "Choose a path" : "Try the other path"}</button>
        <button id="rp-again">Repeat this path</button>
      </div><a href="${list}">More ${unit.level} role-plays →</a>`, focus);
    $("#rp-again").onclick = () => {
      state.paths[state.active] = {...blankPath(), last:row.last};
      save();
      draw();
    };
  }
  function draw(focus = true) {
    const i = state.active;
    if (i === -1) return choose(focus);
    const row = state.paths[i];
    const view = {build, write:compose, compare, end:finish}[row.stage];
    view(book.paths[i], row, focus);
  }
  draw(false);
}
