import { $, h, get, set, data, icon, levels, shuffle, logEvent } from "./core.js";
import { playStudyClip, stopStudyAudio, pauseOrResume, prepareStudyClips, position } from "./study-audio.js";
import { candidates, selectRound, historyFor, review, prefix } from "./coach-schedule.js?v=1";

const studio = level => "/German-Pocket-Teacher/listening/?level=" + level;
const url = level => studio(level) + "&amp;coach=1";
const date = at => new Date(at).toLocaleString("en", {
  weekday:"short", day:"numeric", month:"short", hour:"numeric", minute:"2-digit"
});
const labels = { independent:"Correct by ear", supported:"Correct with support", miss:"Try again later" };
const answerOptions = t => [t.answer, ...t.other];
const choose = (el, markup) => {
  el.innerHTML = markup;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:"start", behavior:"instant"});
};

export function invitation(items, level) {
  const {due, missed, fresh, later} = candidates(items, get, Date.now());
  const count = Math.min(3, due.length + missed.length + fresh.length);
  const inProgress = restore("pocket2:listen-round:v1:" + level, items);
  const message = inProgress ? "Continue the round you started in this tab" : due.length ? `${due.length} due for review` :
    missed.length ? "Practise a past difficulty" : count ? "Listen, decide and build a reply" : "Next review " + date(later[0]?.due);
  return `<aside class="lc-invite" aria-label="Listening Coach">
    <span class="lc-badge">${icon("headphones",26)}</span>
    <div><h2>Listening Coach</h2><p>${h(message)}</p></div>
    <a class="button primary" href="${url(level)}">${inProgress ? "Resume " + level : count ? "Start " + level + " practice" : "Review schedule"}</a>
  </aside>`;
}

// A reply is open-ended. The tiles practise the order of ONE example,
// never grade the learner's own phrasing, pronunciation or speaking level.
function buildReply(el, task) {
  const parts = task.model;
  const order = shuffle(parts.map((_, i) => i));
  if (order.every((v,i) => v === i)) order.push(order.shift());
  el.innerHTML = `<h3>Try a reply</h3><p>${h(task.respond)}</p>
    <p class="lc-note">Say it your way, then put one example in order.</p>
    <div class="lc-parts">${order.map(i=>`<button type="button" lang="de" data-part="${i}">${h(parts[i])}</button>`).join("")}</div>
    <p class="lc-line" lang="de" aria-live="polite"></p>
    <div class="lc-bar"><button data-undo disabled>Undo</button><button data-model>Show example</button></div>
    <div class="lc-model" role="status"></div>`;
  const line = $(".lc-line", el), note = $(".lc-model", el);
  const undo = $("[data-undo]", el), show = $("[data-model]", el);
  const selected = [];
  function reveal(completed) {
    note.innerHTML = `<b>${completed ? "You built the example." : "One possible reply"}</b>
      ${completed ? "" : `<p lang="de">${h(parts.join(" "))}</p>`}<p>${h(task.meaning)}</p>`;
    show.disabled = true;
  }
  function draw() {
    const buttons = [...el.querySelectorAll("[data-part]")];
    buttons.forEach(b => b.disabled = selected.includes(+b.dataset.part));
    line.textContent = selected.map(i => parts[i]).join(" ");
    undo.disabled = !selected.length;
    show.disabled = false;
    note.textContent = "";
    if (selected.length === parts.length) {
      if (selected.every((v,i) => v === i)) reveal(true);
      else {
        const first = selected.findIndex((v,i) => v !== i);
        note.innerHTML = `The example uses <span lang="de">„${h(parts[first])}“</span> in position ${first+1}. Other word orders may work. Undo a step or compare.`;
      }
    }
  }
  el.querySelectorAll("[data-part]").forEach(b => b.onclick = () => {
    selected.push(+b.dataset.part);
    draw();
    ($("[data-part]:enabled", el) || undo).focus({preventScroll:true});
  });
  undo.onclick = () => {
    const index = selected.pop();
    draw();
    $('button[data-part="' + index + '"]', el).focus({preventScroll:true});
  };
  show.onclick = () => reveal(false);
}

// Only an unfinished round travels through a reload in this tab. A new
// round starts blind, even if a Studio card has already shown its solution.
function restore(key, items) {
  try {
    const r = JSON.parse(sessionStorage.getItem(key));
    if (!Array.isArray(r) || !r.length || r.length > 3 ||
        new Set(r.map(x=>x.id)).size !== r.length) return null;
    if (r.every(x => items.some(m=>m.id===x.id) && typeof x.reason === "string" &&
        (x.answer == null || ([0,1,2].includes(x.answer) &&
          Object.hasOwn(labels,x.result) && Number.isSafeInteger(x.due) && x.due > Date.now())))) return r;
  } catch {}
  return null;
}

export async function coach(root, items, level) {
  const tasks = await data("listening-coach-v1");
  if (items.some(x => !tasks[x.id] || !x.de.includes(tasks[x.id].clue)))
    throw Error("Coach materials out of date");
  document.title = level + " Listening Coach | German Pocket Teacher";
  const pool = () => candidates(items, get, Date.now());
  const key = "pocket2:listen-round:v1:" + level;
  const round = restore(key, items) || selectRound(pool(), tasks);
  const message = id => items.find(x => x.id === id);
  let prepared, index = 0;
  while (index + 1 < round.length && round[index].advanced) index++;
  root.innerHTML = `<div class="lc">
    <div class="lc-bar lc-title"><h1>Listening Coach</h1><a href="${studio(level)}">Back to Studio</a></div>
    <nav class="lc-levels" aria-label="Listening Coach level">${levels.map(l =>
      `<a ${l===level?'aria-current="page"':""} href="${url(l)}">${l}</a>`).join("")}</nav>
    <div id="lc-card" tabindex="-1"></div>
    <p id="lc-save" role="status"></p>
    ${round.length ? `<div id="lc-offline"><button>Prepare round audio</button>
    <span role="status">For offline replay while this round stays open.</span></div>` : ""}
    <p class="lc-note">Generated German audio · Progress stays in this browser.
    <a href="/German-Pocket-Teacher/resources/#backupPanel">Back up progress</a></p>
  </div>`;
  const card = $("#lc-card"), warning = $("#lc-save"), offline = $("#lc-offline");
  function persist(finished = false) {
    try {
      if (finished) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(round));
    } catch {
      warning.textContent = "This tab can’t keep the round through a refresh.";
    }
  }
  if (offline) {
    const button = $("button", offline), status = $("span", offline);
    button.onclick = async () => {
      button.disabled = true;
      status.textContent = "Checking the audio for this round…";
      prepared = await prepareStudyClips(round.map(x=>message(x.id).de)) || undefined;
      status.textContent = prepared ? "Audio ready. Keep this tab open for offline replay." :
        "Couldn’t prepare all messages. Reconnect to retry or use a transcript.";
      button.disabled = !!prepared;
      button.textContent = prepared ? "Audio ready" : "Retry audio";
    };
  }
  function summary() {
    persist(true);
    offline?.remove();
    const {due,missed,fresh,later} = pool();
    const remaining = due.length + missed.length + fresh.length;
    const failed = round.some(x=>x.failed);
    const upcoming = later.length ? `<p>Next scheduled review <b>${h(date(later[0].due))}</b></p>` : "";
    choose(card, `<div class="lc-box lc-summary">
      <p class="eyebrow">${level} · Listening Coach</p>
      <h2>${round.length ? "Round complete" : "You’re up to date"}</h2>
      ${round.map(x => `<div class="lc-result"><span>${h(tasks[x.id].focus)}</span><b>${labels[x.result]}</b></div>`).join("")}
      ${failed ? '<p>Some work couldn’t be saved. Check your browser storage before continuing.</p>' : ""}
      ${remaining ? `<p>${due.length} ready for review · ${missed.length + fresh.length} new messages left</p>` : ""}
      ${upcoming}
      <p class="lc-note">A missed or supported answer comes back in 10 minutes. Independent answers return after 1, 3, 7, 14 and then 30 days.</p>
      <div class="lc-bar">${remaining && !failed ? `<a class="button primary" href="${url(level)}">Next round</a>` : ""}
      <a class="button" href="${studio(level)}">Explore ${level} messages</a></div>
    </div>`);
  }
  function draw(move = false) {
    const step = round[index], x = message(step.id), t = tasks[step.id];
    const lang = level.startsWith("B") ? "de" : "en", options = answerOptions(t);
    const markup = `<section class="lc-box" data-message="${x.id}" aria-labelledby="lc-task">
      <div class="lc-bar lc-count"><b>${level} · ${h(t.focus)}</b><span>${h(step.reason)} · ${index+1} of ${round.length}</span></div>
      <div class="lc-steps" aria-hidden="true">${round.map((_,i) => `<i class="${i<=index?'on':''}"></i>`).join("")}</div>
      <h2 id="lc-task" lang="${lang}">${h(t.question)}</h2>
      <div class="lc-bar lc-player">
        <button class="primary" data-normal>${icon("volume",18)} Play</button><button data-slow>Slow</button>
        <button data-pause hidden>Pause</button><button data-stop hidden>Stop</button>
      </div>
      <div class="lc-time" hidden><progress max="1" value="0" aria-label="Message playback"></progress><span></span></div>
      <p id="lc-audio" role="status"></p>
      <div class="lc-bar lc-help"><button data-help aria-expanded="false" aria-controls="lc-text">German transcript</button>
        <span>Slow playback and text count as support.</span></div>
      <div id="lc-text" hidden><p lang="de">${h(x.de)}</p></div>
      <div id="lc-choices"></div>
      <div id="lc-response" tabindex="-1"></div>
    </section>`;
    if (move) choose(card, markup);
    else card.innerHTML = markup;
    const output = $("#lc-audio"), text = $("#lc-text"), help = $("[data-help]");
    const stop = $("[data-stop]"), pause = $("[data-pause]"), play = $("[data-normal]");
    const choices = $("#lc-choices"), response = $("#lc-response");
    function support() {
      if (step.answer == null && !step.support) {
        step.support = true;
        persist();
      }
    }
    let ticker;
    const timeline = $(".lc-time",card), meter = $("progress", timeline);
    const timeLabel = $("span",timeline);
    function updateTime(ended = false) {
      const pos = position();
      if (!pos && !ended) return;
      const t = ended ? meter.max : pos.time;
      if (pos) meter.max = pos.duration;
      meter.value = t;
      timeLabel.textContent = Math.floor(t) + " / " + Math.floor(meter.max) + " s";
      timeline.hidden = false;
    }
    function listen(slow) {
      const started = playStudyClip(x.de, "de", {
        inline:true, slow, prepared,
        onStatus(msg, state) {
          clearInterval(ticker);
          if (state === "playing") {
            updateTime();
            ticker = setInterval(updateTime, 250);
          } else if (state === "done") updateTime(true);
          else if (state !== "paused") timeline.hidden = true;
          const active = ["playing","paused"].includes(state);
          pause.hidden = !active;
          stop.hidden = !(active || state==="loading");
          pause.textContent = state==="paused" ? "Resume" : "Pause";
          output.textContent = state==="error" ? "Audio couldn’t play. Reconnect and try again, or open the German transcript." : msg;
          if (state==="playing") {
            if (slow) support();
            output.textContent = slow ? "Playing slowly." : "Playing at normal speed.";
          }
          if (state==="done") {
            play.textContent = "Replay";
            if (step.answer == null && !choices.firstChild)
              output.textContent = "Playback finished. Choose an answer below.";
            ask();
          }
        }
      });
      if (!started) output.textContent = "Audio unavailable. Try again or open the German transcript.";
    }
    play.onclick = () => listen(false);
    $("[data-slow]").onclick = () => listen(true);
    pause.onclick = pauseOrResume;
    stop.onclick = () => { stopStudyAudio(); play.focus({preventScroll:true}); };
    help.onclick = () => {
      text.hidden = !text.hidden;
      help.setAttribute("aria-expanded", String(!text.hidden));
      help.textContent = text.hidden ? (step.answer == null ? "German transcript" : "Transcript and English") : "Hide transcript";
      if (!text.hidden) {
        support();
        if (step.answer == null && stop.hidden) output.textContent = "Transcript used. Choose an answer below.";
        ask();
      }
    };
    function feedback(scroll) {
      choices.replaceChildren();
      output.textContent = "";
      const correct = step.answer === 0;
      const at = x.de.indexOf(t.clue);
      text.innerHTML = `<p lang="de">${h(x.de.slice(0,at))}<mark>${h(t.clue)}</mark>${h(x.de.slice(at+t.clue.length))}</p><p>${h(x.en)}</p>`;
      help.textContent = text.hidden ? "Transcript and English" : "Hide transcript";
      $(".lc-help span").textContent = "";
      const html = `<div class="lc-proof">
        <h3>${labels[step.result]}</h3>
        ${correct ? "" : `<p>Your choice · <span lang="${lang}">${h(options[step.answer])}</span></p>`}
        <p>Answer · <b lang="${lang}">${h(t.answer)}</b></p>
        <blockquote lang="de">„${h(t.clue)}“</blockquote><p>${h(t.why)}</p>
        <button data-replay>${icon("volume",16)} Listen again</button>
        <p class="lc-note">${step.failed ? "Couldn’t save this review on this device." : "Review " + h(date(step.due))}</p>
      </div><div class="lc-reply"></div>
      <button class="primary" data-next>${index+1===round.length?"Finish round":"Next message"} →</button>`;
      response.innerHTML = html;
      $("[data-replay]").onclick = () => {
        play.focus({preventScroll:true});
        play.scrollIntoView({block:"center",behavior:"instant"});
        listen(false);
      };
      buildReply($(".lc-reply"), t);
      $("[data-next]").onclick = () => {
        stopStudyAudio();
        step.advanced = true;
        if (++index===round.length) return summary();
        persist();
        draw(true);
      };
      if (scroll) {
        response.focus({preventScroll:true});
        response.scrollIntoView({block:"start",behavior:"instant"});
      }
    }
    function ask() {
      if (choices.firstChild || step.answer != null) return;
      choices.innerHTML = `<fieldset><legend>Choose one answer</legend>
        ${shuffle([0,1,2]).map(i => `<label><input type="radio" name="lc" value="${i}"><span lang="${lang}">${h(options[i])}</span></label>`).join("")}
        <button class="primary" data-check disabled>Check answer</button></fieldset>`;
      const check = $("[data-check]");
      choices.onchange = () => check.disabled = false;
      check.onclick = () => {
        const chosen = $("input:checked",choices);
        if (!chosen || step.answer != null) return;
        stopStudyAudio();
        step.answer = Number(chosen.value);
        step.result = step.answer ? "miss" : step.support ? "supported" : "independent";
        const prior = historyFor(x.id, get), row = review(prior, step.result, Date.now());
        step.due = row.due;
        if (row !== prior) {
          step.failed = !set(prefix + x.id,row);
          if (!step.failed) logEvent("listening-coach:" + x.id);
        }
        persist();
        feedback(true);
      };
    }
    if (step.answer != null) feedback(false);
    else output.textContent = "Listen to the end or open the transcript to see your choices.";
  }
  window.addEventListener("pagehide",stopStudyAudio);
  if (!round.length) return summary();
  persist();
  draw();
}
