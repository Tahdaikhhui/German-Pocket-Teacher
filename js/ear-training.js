import { h, icon, get, set } from "./core.js";
import { hasStudyClip } from "./study-audio.js";
import { speakGerman, stopGerman } from "./voice-v182.js";

// The listening text lives in memory. Keep the transcript and answers out of
// button titles, accessible names and the initial screen-reader output.
const words = /[\p{L}]+(?:[-’'][\p{L}]+)*/gu;
const clean = (s) =>
  s
    .normalize("NFC")
    .toLocaleLowerCase("de")
    .trim()
    .replace(/^[„"']+|[“".?!,]+$/g, "");
const keyboard = (s) =>
  s
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss");
export function linesOf(s) {
  return s
    .trim()
    .split(/(?<=[.!?])\s+/u)
    .filter(Boolean);
}
export function challenge(line, index) {
  const tokens = [...line.matchAll(words)];
  const meaningful = tokens.filter(
    (w) =>
      w[0].length > 3 &&
      !/^(eine|einen|einer|einem|eines|sind|wurde|haben|dass|oder|aber|wird|sein|auch|ihre|noch|hier|diese|dieser|eine|mein|meine|bitte|kann|mehr|sich|dieses|nicht|sehr|euch|ihnen|unser|unsere|wäre|über|wird)$/i.test(
        w[0],
      ),
  );
  const choices = meaningful.length ? meaningful : tokens;
  const match =
    choices[(index + Math.floor(choices.length / 2)) % choices.length];
  if (!match) return null;
  return {
    word: match[0],
    before: line.slice(0, match.index),
    after: line.slice(match.index + match[0].length),
  };
}
export function earTraining(host, id, rows) {
  const lines = rows.filter((x) => x.de && hasStudyClip(x.de));
  if (!lines.length) return;
  const key = "sound:lines:" + id;
  const saved = get(key, {});
  const done = new Set(
    Array.isArray(saved?.done)
      ? saved.done.filter(
          (i) => Number.isInteger(i) && i >= 0 && i < lines.length,
        )
      : [],
  );
  let i = Number.isInteger(saved?.at) && lines[saved.at] ? saved.at : 0;
  let task,
    revealed = false,
    tries = 0;
  const card = document.createElement("details");
  card.className = "ear";
  card.innerHTML = `<summary><span>${icon("headphones", 20)} Practise by ear</span><small></small></summary>
 <div class="ear-in"><div class="ear-nav"><button type="button" data-prev aria-label="Previous line">←</button><div><b data-counter aria-live="polite"></b><progress aria-label="Lines practised" max="${lines.length}" value="0"></progress></div><button type="button" data-next aria-label="Next line">→</button></div>
 <p class="ear-instruction">Listen once, repeat aloud, then type the missing word.</p>
 <div class="ear-buttons"><button type="button" class="primary" data-line>${icon("volume", 17)} Play line</button><button type="button" data-slowl>Slow</button><button type="button" data-show aria-expanded="false">Show line</button></div>
 <p class="fine ear-state" role="status"></p>
 <p data-example hidden></p>
 <form class="ear-form"><p class="ear-quote" lang="de" data-gap></p>
 <label>Missing word<input autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" lang="de" maxlength="100" required></label>
 <button type="submit">Check word</button></form>
 <p class="ear-result" role="status"></p></div>`;
  host.append(card);
  const $ = (sel) => card.querySelector(sel);
  const input = $("input"),
    result = $(".ear-result"),
    example = $("[data-example]");
  function save() {
    const stored = get(key, {});
    if (Array.isArray(stored?.done))
      for (const n of stored.done)
        if (Number.isInteger(n) && n >= 0 && n < lines.length) done.add(n);
    set(key, { at: i, done: [...done] });
  }
  function counts() {
    $("small").textContent = done.size
      ? done.size + " / " + lines.length + " practised"
      : lines.length + (lines.length === 1 ? " line" : " lines");
    $("progress").value = done.size;
    $("[data-counter]").textContent =
      "Line " +
      (i + 1) +
      " of " +
      lines.length +
      (done.has(i) ? " · Practised" : "");
  }
  function reveal(on) {
    revealed = on;
    example.hidden = !on;
    $("[data-show]").textContent = on ? "Hide line" : "Show line";
    $("[data-show]").setAttribute("aria-expanded", String(on));
    example.innerHTML = on
      ? `<strong lang="de">${h(lines[i].de)}</strong>${lines[i].en ? "<span>" + h(lines[i].en) + "</span>" : ""}`
      : "";
  }
  function redraw() {
    const line = lines[i];
    tries = 0;
    task = challenge(line.de, i);
    reveal(false);
    counts();
    $("[data-prev]").disabled = i === 0;
    $("[data-next]").disabled = i === lines.length - 1;
    $(".ear-form").hidden = !task;
    input.value = "";
    result.textContent = "";
    $(".ear-state").textContent = "";
    if (task)
      $("[data-gap]").innerHTML =
        h(task.before) +
        '<span aria-label="Missing word">…</span>' +
        h(task.after);
  }
  function go(delta) {
    stopGerman();
    i = Math.min(lines.length - 1, Math.max(0, i + delta));
    redraw();
    save();
    $("[data-line]").focus({ preventScroll: true });
  }
  function play(slow) {
    speakGerman(lines[i].de, {
      slow,
      onStatus: (text, state) => {
        $(".ear-state").textContent =
          state === "done" ? "Your turn. Repeat the line aloud." : text;
      },
    });
  }
  $("[data-line]").onclick = () => play(false);
  $("[data-slowl]").onclick = () => play(true);
  $("[data-next]").onclick = () => go(1);
  $("[data-prev]").onclick = () => go(-1);
  $("[data-show]").onclick = () => reveal(!revealed);
  $(".ear-form").onsubmit = (e) => {
    e.preventDefault();
    const guess = clean(input.value),
      answer = clean(task.word);
    if (!guess) {
      input.focus();
      return;
    }
    if (guess === answer || keyboard(answer) === guess) {
      done.add(i);
      save();
      counts();
      result.textContent =
        (guess === answer ? "Correct. " : "Keyboard spelling accepted. ") +
        task.word +
        " fits here. " +
        (done.size === lines.length
          ? "You’ve practised every line."
          : "Try saying the whole line from memory.");
      reveal(true);
    } else {
      tries++;
      result.textContent =
        (tries === 1
          ? "Listen again at slow speed. "
          : "The word starts with “" + task.word[0] + "”. ") +
        "Try again or show the line.";
      input.select();
    }
  };
  redraw();
}
