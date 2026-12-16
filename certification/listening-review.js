import {playStudyClip, stopStudyAudio, hasStudyClip} from '../js/study-audio.js';

// Bind only after the exam view has been replaced. Keep public buffers in
// the page for replay, so a connection drop at submission does not end study.
export function reviewPlayer(host, script, normal, slow) {
  if (!host || !hasStudyClip(script)) return;
  host.innerHTML = `<div class="cp-row" role="group" aria-label="Review the recording">
    <button type="button" class="cp-button secondary" data-replay="normal">Replay · Normal</button>
    <button type="button" class="cp-button secondary" data-replay="slow">Replay · Slow</button>
    <button type="button" class="cp-button secondary" data-replay="stop">Stop</button>
  </div><p class="cp-muted" role="status">Listen again and compare the wording with your answer.</p>`;
  const status = host.querySelector('[role=status]');
  let playing=false;
  host.onclick = e => {
    const mode = e.target.closest('[data-replay]')?.dataset.replay;
    if (!mode) return;
    stopStudyAudio();
    if (mode === 'stop') return;
    const error = 'Audio unavailable. Read the transcript or reconnect to replay.';
    if (!playStudyClip(script,'de',{
      slow: mode === 'slow',
      prepared: mode === 'slow' ? slow || normal : normal,
      onStatus: (msg, phase) => { playing=['loading','playing','paused'].includes(phase); status.textContent = phase === 'error' ? error : msg; }
    })) status.textContent = error;
  };
  host.closest('details')?.addEventListener('toggle', e => {
    if (!e.target.open && playing) stopStudyAudio();
  });
}
