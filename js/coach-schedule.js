// Coach history shares the four-skills backup namespace. One record per
// message lets an additive restore bring back missing work on another level.
export const prefix = "skills-v15:coach:";
const minute = 60000;
const intervals = [10 * minute, ...[1, 3, 7, 14, 30].map(days => days * 1440 * minute)];

export function historyFor(id, get) {
  const row = get(prefix + id, null);
  if (!row || !Number.isSafeInteger(row.at) || row.at < 1 ||
      !Number.isInteger(row.stage) || !intervals[row.stage] ||
      !["independent", "supported", "miss"].includes(row.result) ||
      (row.stage > 0) !== (row.result === "independent") ||
      row.due !== row.at + intervals[row.stage] || row.due > 8.64e15) return null;
  return row;
}

export function review(previous, result, now) {
  // An early repeat (including a second tab) cannot award another interval.
  if (previous && previous.due > now) return previous;
  const stage = result === "independent"
    ? Math.min((previous?.stage || 0) + 1, intervals.length - 1) : 0;
  return { at: now, stage, result, due: now + intervals[stage] };
}

export function nextLevel(keys, get, now) {
  let first;
  for (const k of keys) {
    if (!k.startsWith(prefix)) continue;
    const id = k.slice(prefix.length);
    const match = /^(?:l10|v20)-([ab][12])-[a-z0-9-]+$/.exec(id);
    const row = match && historyFor(id, get);
    if (row && row.due <= now && (!first || first.due > row.due))
      first = { level: match[1].toUpperCase(), due: row.due };
  }
  return first?.level;
}

export function candidates(items, get, now) {
  const due = [], missed = [], fresh = [], later = [];
  for (const x of items) {
    const row = historyFor(x.id, get);
    if (row) {
      (row.due <= now ? due : later).push({ id:x.id, ...row });
      continue;
    }
    // Read past Studio attempts only as a signal. Keep their answers intact.
    const needsHelp = x.questions.some((q, i) => {
      const value = get("answer-v10:" + x.id + ":" + i, null);
      return q.options.includes(value) && value !== q.answer;
    });
    (needsHelp ? missed : fresh).push({ id:x.id });
  }
  for (const list of [due, later]) list.sort((a, b) => a.due - b.due);
  return { due, missed, fresh, later };
}

export function selectRound(pool, tasks) {
  const round = [];
  function take(list, reason) {
    for (const {id} of list) {
      if (round.length >= 3) return;
      if (!round.some(x => x.id === id)) round.push({ id, reason });
    }
  }
  take(pool.due, "Review");
  take(pool.missed, "Studio retry");
  // Follow an earlier difficulty with an unused message testing the same
  // skill. Never displace a due item or mark the companion as mastered.
  for (const item of [...pool.due.filter(x => !x.stage), ...pool.missed]) {
    if (round.length >= 3) break;
    take(pool.fresh.filter(x => tasks[x.id].focus === tasks[item.id].focus), "New context");
  }
  take(pool.fresh, "New");
  return round;
}
