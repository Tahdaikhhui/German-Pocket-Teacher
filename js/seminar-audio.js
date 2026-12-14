import { $, $$, h, icon } from "./core.js";
import { playSeminar, stopStudyAudio } from "./study-audio.js";

export function seminarAudio(q) {
  return `<div class="actions">
    <button class="primary" data-seminar-play="normal">${icon("volume", 18)} Listen</button>
    <button data-seminar-play="slow">Slow</button>
  </div><p class="fine" role="status" id="clip-status">Generated German audio · Listen before reading.</p>
  <details id="transcript"><summary>Show transcript</summary><p lang="de">${h(q.text)}</p></details>`;
}
export function bindSeminarAudio(clip) {
  const status = $("#clip-status");
  const fail = "Audio unavailable. Retry or open the transcript.";
  for (const b of $$("[data-seminar-play]")) {
    b.onclick = () => {
      if (b.hasAttribute("data-active")) return stopStudyAudio();
      if (
        !playSeminar(clip, {
          slow: b.dataset.seminarPlay === "slow",
          onStatus: (message, state) => {
            b.toggleAttribute(
              "data-active",
              ["loading", "playing", "paused"].includes(state),
            );
            status.textContent = state === "error" ? fail : message;
          },
        })
      )
        status.textContent = fail;
    };
  }
}
