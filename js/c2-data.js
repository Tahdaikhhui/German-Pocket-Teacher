import { data } from "./core.js";

// The same published recording must always have the same transcript in
// lessons, the notebook and spaced review. The tasks are specific to C2.
let pending;
export function loadDossiers() {
  if (!pending) pending = Promise.all([data("c2-v1"), data("seminars")])
    .then(([pack, recordings]) => Object.fromEntries(Object.entries(pack).map(([id, unit]) => {
      const recording = recordings[unit.audio];
      const texts = [unit.text, recording.questions[1].text, unit.stem];
      const questions = unit.items.map((q,i) => ({...q, text:texts[i]}));
      return [id, {...unit, questions, clip:recording.clip}];
    }))).catch(error => { pending = null; throw error; });
  return pending;
}
