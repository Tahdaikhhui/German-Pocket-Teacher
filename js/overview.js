import { get, h, data } from "./core.js";
import { base, arrow, meter, journey, recentList } from "./journey.js";
import {
  readAttempt,
  scoreFromKeys,
  submitted,
} from "../certification/mock/revision.js";
export async function overview() {
  const [study, reference, lex, ak, bk, ...packs] = await Promise.all([
    journey(),
    ...[
      "reference.v2",
      "lexicon.v2",
      "exam-keys-A1",
      "exam-keys-A2",
      "reading-v10",
      "listening-v10",
      "speaking-v10",
      "writing-v10",
    ].map(data),
  ]);
  const { all, stages, first, complete, current, recent } = study;
  const attempts = [];
  for (const { lvl, n, keys } of [...ak, ...bk]) {
    for (const mode of [false, true]) {
      const a = readAttempt(lvl.toLowerCase() + "-" + n, mode);
      if (submitted(a))
        attempts.push({
          a,
          score: scoreFromKeys(keys, a.answers).points,
          n,
          level: lvl,
          mode,
        });
    }
  }
  const last = attempts.sort((a, b) => b.a.endedAt - a.a.endedAt)[0];
  const rows = [
    [
      "Vocabulary reviewed",
      lex.entries.filter((x) => get("review:" + x.id)?.box >= 0).length,
      lex.entries.length,
      "practice",
    ],
    [
      "Grammar practised",
      reference.grammar.filter(
        (x) =>
          get("gram-reviewed:" + x.id, false) ||
          Number.isInteger(get("gram:" + x.id, {})[0]),
      ).length,
      reference.grammar.length,
      "grammar",
    ],
    ...packs.map(({ items }, i) => {
      const name = ["Reading", "Listening", "Speaking", "Writing"][i];
      return [
        name,
        items.filter((x) => get("lesson:v10:" + x.id, false)).length,
        items.length,
        name.toLowerCase(),
      ];
    }),
  ];
  return `<div class="overview"><div class="paper"><div class="ring" style="--done:${(100 * complete) / all.length}%"><b>${Math.round((100 * complete) / all.length)}%</b></div><div><p class="eyebrow">${current?.level || first.level} · Guided study</p><h2>${complete} of ${all.length} lessons</h2><p>${first.level} · ${h(first.title)}</p><a class="button primary" href="${first.url}">${current ? "Continue" : "Start learning"} ${arrow}</a></div></div><div class="paper"><h2>Mock exams</h2>
 ${last ? `<p>${last.level} · Paper ${last.n} · ${last.mode ? "Transcript" : "Listening"}<br>Reading and listening · <b>${last.score.toFixed(1)} / 50</b></p>` : "<p>Complete a practice exam to see your reading and listening scores here.</p>"}
 <a class="button" href="${base}certification/${last ? "dashboard/?level=" + last.level : ""}">${last ? "View exam history" : "Choose a mock exam"} ${arrow}</a></div></div>
 <div class="twocol"><section class="paper"><h2>Practice by skill</h2>${rows.map(([title, n, total, k]) => `<a class="measure" href="${base + k}/"><b>${title}</b><small>${n} / ${total}</small>${meter(n, total, title)}</a>`).join("")}</section>
 <section class="paper"><h2>${recent.length ? "Recent lessons" : "Your courses"}</h2>${recentList(recent) || stages.map((x) => `<a class="skill-line" href="${base + (x.l === "Pre-A1" ? "pre-a1" : "courses/" + x.l)}/">${x.l} · ${x.total} lessons ${arrow}</a>`).join("")}<a class="button" href="${base}resources/#backupPanel">Back up or restore progress</a></section></div>`;
}
