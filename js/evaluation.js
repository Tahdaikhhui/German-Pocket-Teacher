import { $, h, icon } from "./core.js";
import { playEvaluation, stopStudyAudio } from "./study-audio.js";
export const campus = "/German-Pocket-Teacher/academy/";
export const badge = (txt) => `<span class="ed-label">${h(txt)}</span>`;
export function choices(q, i, answer) {
  return `<fieldset class="ed-options" data-index="${i}"><legend>${h(q.prompt)}</legend>
 ${q.options.map((opt, j) => `<label><input type="radio" name="q${i}" value="${j}" ${answer === j ? "checked" : ""}><span>${h(opt)}</span></label>`).join("")}</fieldset>`;
}
export function listenBox(script) {
  return `<div class="actions"><button type="button" id="ed-listen" class="primary">${icon("volume", 18)} Play audio</button><button id="ed-slow" type="button">Slow</button></div>
 <p class="fine" role="status" id="ed-note">Generated German audio. Opening the transcript marks this as supported practice.</p>
 <details class="ed-script"><summary>Read transcript</summary><p lang="de">${h(script)}</p></details>`;
}
export function bindListen(clip, assisted) {
  const transcript = $(".ed-script"),
    note = $("#ed-note");
  if (!transcript) return;
  transcript.ontoggle = () => {
    if (transcript.open) assisted();
  };
  for (const id of ["ed-listen", "ed-slow"]) {
    const b = $("#" + id);
    b.onclick = () => {
      if (b.hasAttribute("data-active")) return stopStudyAudio();
      const fail = "Could not play audio. Retry or open the transcript.";
      if (
        !playEvaluation(clip, {
          slow: id === "ed-slow",
          onStatus: (text, status) => {
            note.textContent = status === "error" ? fail : text;
            b.toggleAttribute(
              "data-active",
              ["playing", "loading", "paused"].includes(status),
            );
          },
        })
      )
        note.textContent = fail;
    };
  }
}
export function mark(q, v) {
  return `<details class="ed-answer" lang="${q.skill && q.unit.startsWith("A1-") ? "en" : "de"}"><summary lang="en">${v === q.correct ? "✓ Correct" : v == null ? "Skipped" : "Review"} · <span lang="${q.skill && q.unit.startsWith("A1-") ? "en" : "de"}">${h(q.prompt)}</span></summary>
 ${v != null && v !== q.correct ? `<p><span lang="en">Your answer</span> · ${h(q.options[v])}</p>` : ""}<p><span lang="en">Key</span> · <strong>${h(q.options[q.correct])}</strong></p><p>${h(q.why)}</p></details>`;
}
export function render(title, body, focus = true) {
  stopStudyAudio();
  document.title = title + " | German Pocket Teacher";
  const root = $("#app");
  root.innerHTML = `<div class="ed-room">${body}</div>`;
  if (focus) {
    root.focus({ preventScroll: true });
    root.scrollIntoView({ block: "start" });
  }
}
