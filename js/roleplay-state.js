// Path numbers follow the authored order, never the order of shuffled buttons.
// Keep each conversation in a separate record in the existing skills backup.
export const roleKey = id => "skills-v15:roleplay:" + id;
export const blankPath = () => ({ stage: "build", picks: [], draft: "", last: "" });
export const freshRole = () => ({
  v: 1, active: -1, paths: [blankPath(), blankPath()],
});

export function validRole(value) {
  return value?.v === 1 && [-1, 0, 1].includes(value.active) &&
    Array.isArray(value.paths) && value.paths.length === 2 &&
    value.paths.every(p => p &&
      ["build", "write", "compare", "end"].includes(p.stage) &&
      Array.isArray(p.picks) && p.picks.length <= 8 &&
      new Set(p.picks).size === p.picks.length &&
      p.picks.every(n => Number.isInteger(n) && n >= 0 && n < 8) &&
      [p.draft, p.last].every(t => typeof t === "string" && t.length <= 2000) &&
      (["build", "write"].includes(p.stage) || p.draft.trim()) &&
      (p.stage !== "end" || p.last === p.draft));
}

export function roleProgress(id, read) {
  const saved = read(roleKey(id));
  const paths = validRole(saved) ? saved.paths : [];
  return {
    count: paths.filter(p => p.last.trim()).length,
    started: paths.some((p,i) => p.stage !== "end" &&
      (saved.active === i || p.picks.length || p.draft.trim() || p.stage !== "build")),
  };
}
