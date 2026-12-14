import { get, set, logEvent, data, h, norm } from "./core.js";
const prefix = "atlas:apply:";
const later = 86400000;
const clean = (value) =>
  norm(value)
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
export function applicationStats() {
  const due = [],
    missed = [];
  let solved = 0,
    remembered = 0;
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith("pocket2:" + prefix)) continue;
      const id = key.slice(8 + prefix.length),
        row = get(prefix + id, {});
      if (
        !/^(?:start|[AB][12]|C1)-\d\d$/.test(id) ||
        !Number.isSafeInteger(row.due)
      )
        continue;
      if (row.solved) solved++;
      if (row.streak > 1) remembered++;
      if (row.miss) missed.push(id);
      if (row.due <= Date.now())
        due.push({ id, due: row.due, miss: !!row.miss });
    }
  } catch {}
  return {
    due: due.sort((a, b) => Number(b.miss) - Number(a.miss) || a.due - b.due),
    missed,
    solved,
    remembered,
  };
}
function record(id, independent) {
  const old = get(prefix + id, {}),
    now = Date.now();
  // An early retry must not count as delayed recall.
  if (independent && old.due > now) return old;
  const streak = independent ? Math.min(5, (Number(old.streak) || 0) + 1) : 0;
  const row = {
    streak,
    solved: !!old.solved || independent,
    miss: !independent,
    due: now + (independent ? later * [0, 1, 3, 7, 14, 30][streak] : 600000),
  };
  return set(prefix + id, row) ? row : null;
}
export async function mountApplication(box, id) {
  if (!box) return;
  if (!document.querySelector('link[href*="excellence.css"]')) {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/German-Pocket-Teacher/excellence.css";
    document.head.append(css);
  }
  box.classList.add("apply-task");
  box.id = "apply-task";
  let task;
  try {
    task = (await data("apply"))[id];
  } catch {
    box.innerHTML =
      '<p>Could not load the new exercise.</p><button type="button">Retry</button>';
    box.querySelector("button").onclick = () => mountApplication(box, id);
    return;
  }
  if (!task) {
    box.hidden = true;
    return;
  }
  const query = (s) => box.querySelector(s);
  const lang = id.startsWith("C1-") ? "de" : "en";
  const [pre, post] = task.line.split("___");
  box.innerHTML = `<div class="ap-kind">Independent practice · ${h(id.replace("start-", "Pre-A1 · "))}</div>
 <h2>Try a new example</h2>
 <p lang="de" class="ap-text">${h(pre)}<strong>___</strong>${h(post)}</p>
 <p lang="${lang}">${h(task.cue)}</p>
 <form><label>Your answer<input type="text" autocomplete="off" required maxlength="100" spellcheck="false" lang="de"></label>
 <div class="actions"><button class="primary" type="submit">Check answer</button><button type="button" data-model>Show answer</button></div></form>
 <div class="ap-response" role="status"></div>`;
  let helped = false,
    first = true;
  const field = query("input"),
    feedback = query(".ap-response");
  const show = (reveal) => {
    const match =
      !reveal && task.answers.find((a) => clean(a) === clean(field.value));
    const ok = !!match;
    if (!reveal && !field.value.trim()) {
      field.focus();
      return;
    }
    const independent = ok && !helped;
    const saved = first ? record(id, independent) : get(prefix + id, null);
    first = false;
    helped = true;
    logEvent("apply:" + id);
    feedback.dataset.ok = ok ? "yes" : "no";
    const tip = !saved
      ? "Progress could not be saved."
      : saved.miss
        ? "Return through the notebook after " +
          new Date(saved.due).toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          }) +
          " to try again from memory."
        : "Scheduled for " +
          new Date(saved.due).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          }) +
          ".";
    const result = reveal
      ? "Model answer"
      : ok
        ? "Correct"
        : "Compare your answer";
    const answer = match || task.answers[0];
    feedback.innerHTML = `<b>${result}</b><p lang="de">${h(pre)}<strong>${h(answer)}</strong>${h(post)}</p>
 ${task.answers.length > 1 ? `<small>Also accepted · ${h(task.answers.filter((a) => a !== answer).join(", "))}</small>` : ""}
 <p lang="${lang}">${h(task.reason)}</p><small>${h(tip)} <a href="/German-Pocket-Teacher/academy/?review=1">Review notebook</a></small>`;
    if (!ok) {
      field.focus();
      field.select();
    }
  };
  query("form").onsubmit = (e) => {
    e.preventDefault();
    show(false);
  };
  query("[data-model]").onclick = () => show(true);
  if (location.hash === "#apply-task") box.scrollIntoView({ block: "start" });
}
export function reviewApplications(study) {
  const { missed, due, remembered, solved } = applicationStats();
  const list = [...new Set([...due.map((r) => r.id), ...missed])]
    .map((id) => study.all.find((x) => x.id === id))
    .filter(Boolean);
  if (!list.length && !solved) return "";
  return `<section class="paper"><h2>Independent practice</h2><p>${solved} answered independently · ${due.length} due now · ${remembered} recalled on a later day</p>
 ${list.map((u) => `<p><a href="${u.url}${u.level === "C1" ? "&step=phrases" : ""}#apply-task">${h(u.level)} · ${h(u.title)}</a> · ${due.some((r) => r.id === u.id) ? "Due now" : "Retry after a break"}</p>`).join("")}</section>`;
}
