import {applicationStats,reviewApplications} from "./application.js";
import {
  $,
  $$,
  h,
  data,
  get,
  set,
  params,
  activeLevel,
  logEvent,
  icon,
  listen,
  listenEnglish,
  sectionHead,
  bindQuestions,
  shuffle,
} from "./core.js";
import { base, courseNames as names, journey, arrow, meter } from "./journey.js";
import { seminars } from "./seminar-index.js";
import { recall, activity } from "./recall.js?v=academy31";
import { campus, exams, records } from "./desk.js?v=academy31";
const root = $("#app"),
  levels = Object.keys(names);
const href = (l) => l === "C1" ? base+"courses/C1/" : campus + "?level=" + l;
const lab = (m) => campus + "?lab=" + m.id;
const key = (m) => "academy:lab:" + m.id;
const saved = (m) => get(key(m), {});
const reviewed = (m) =>
  saved(m).reviewed === true &&
  typeof saved(m).draft === "string" &&
  saved(m).draft.trim().length > 0;
const nav = (l) =>
  `<nav class="nav31" aria-label="Academy levels">${levels.map((x) => `<a href="${href(x)}" ${l === x ? 'aria-current="page"' : ""}>${x}</a>`).join("")}<a href="${campus}?review=1">Mistake notebook</a><a href="${campus}?papers=${l==="B2"||l==="C1"?l:"B1"}">B1–C1 papers</a></nav>`;
const link = (url, label) =>
  `<a class="button" href="${h(url)}">${h(label)} ${arrow}</a>`;
const over = (s) => `<div class="cap31">${h(s)}</div>`;
export async function academy() {
  if (params.has("place")) return (await import("./placement.js")).place();
  if (params.has("papers")) return (await import("./paper-room.js")).paperRoom();
  const [study, { modules }] = await Promise.all([journey(), data("academy")]);
  const target = modules.find((m) => m.id === params.get("lab"));
  if (params.has("start")) return orientation(modules);
  if (params.has("review")) return notebook(study, modules);
  if (target) return workshop(target, modules, study);
  const level = [
    params.get("level"),
    get("atlas:v20:plan", {}).level,
    study.current?.level,
    get("level"),
    "Pre-A1",
  ].find((l) => levels.includes(l));
  if(level==="C1") return (await import("./seminars.js")).openSeminars(level);
  const stage = study.stages.find((x) => x.l === level),
    group = modules.filter((m) => m.level === level);
  const next = stage.items.findIndex((u) => !u.done);
  root.innerHTML =
    sectionHead(
      "German Pocket Teacher · Academy",
      names[level],
      `${stage.count} of ${stage.total} lessons complete · ${group.filter(reviewed).length} of ${group.length} challenges self-reviewed`,
    ) +
    nav(level) +
    `<div class="module31"><div class="track31">${group
      .map((m) => {
        const lessons = stage.items.slice(m.first - 1, m.last),
          done = lessons.filter((x) => x.done).length,
          focus = next >= m.first - 1 && next < m.last;
        return `<section class="paper step31" data-level="${level}">${over(level + "  /  Module 0" + m.number + (m.final ? "  ·  Final project" : ""))}<h2>${h(m.title)}</h2><p>${h(m.goal)}</p>
 <details ${focus ? "open" : ""}><summary>Lessons ${m.first}–${m.last} · ${done}/${lessons.length} complete</summary><ol start="${m.first}">${lessons.map((u) => `<li><a href="${u.url}">${h(u.title)} ${u.done ? "✓" : u === stage.items[next] ? "· Next" : ""}</a></li>`).join("")}</ol></details>
 <a class="challenge31" href="${lab(m)}">${reviewed(m) ? "Revisit challenge" : saved(m).draft ? "Continue challenge" : "Try the challenge"} ${arrow}</a></section>`;
      })
      .join(
        "",
      )}</div><aside><section class="paper"><h2>How to study</h2><p>Start with the next lesson or try a challenge first. If you need help, revisit the linked examples. Come back tomorrow and try again without hints.</p>${meter(stage.count, stage.total, level)}<div class="actions">${link(campus + "?place=1", "Find my level")}${link(base + "planner/", "Plan my week")}</div></section>
 <section class="paper"><h2>Use your German</h2>${level.startsWith("B")?link(base+"courses/"+level+"/?workshop=all",level+" four-skill workshops"):""}<p>Try a conversation with support, then respond to a new speaker on your own.</p>${link(base + "scenarios/?level=" + level, "Everyday scenarios")}${level !== "Pre-A1" ? `<p>${level.startsWith("A") ? "Try a timed paper after practising all four skills." : "Work on one exam skill at a time."}</p>${link(exams(level), level + " exam practice")}` : ""}</section></aside></div>`;
}
function orientation(modules) {
  const tasks = [
    ["Spell your name and ask where the station is.", "Wo ist der Bahnhof?"],
    [
      "Say when and how you get to work.",
      "Um acht fahre ich mit dem Bus zur Arbeit.",
    ],
    [
      "Give a reason and suggest a new time.",
      "Ich komme später, weil der Zug ausfällt. Geht es um vier?",
    ],
    [
      "Make a complaint and propose a solution.",
      "Obwohl ich früh bestellt habe, fehlt das Paket. Könnten Sie es erneut schicken?",
    ],
    [
      "Qualify a claim and state a condition for agreement.",
      "Die Zahlen überzeugen mich nur teilweise. Ich könnte zustimmen, sofern wir die Ergebnisse überprüfen.",
    ],
  ];
  root.innerHTML =
    sectionHead(
      "Optional · 2 minutes",
      "Find your starting point",
      "Read each task and say a reply before opening the example. Tick the things you can do independently. This self-check does not certify a level.",
    ) +
    `<p><a href="${campus}?place=1">Try the reading, listening and language check →</a></p><section class="paper entry31">${tasks.map(([q, s], i) => `<div><label><input type="checkbox" data-can="${i}"><b>${h(q)}</b></label><details><summary>One possible reply</summary><p lang="de">${h(s)}</p>${listen(s, "Hear the reply")}</details></div>`).join("")}<button type="button" class="primary" id="suggest31">Show a starting point</button><div id="suggestion31" role="status"></div></section>` +
    nav("");
  $("#suggest31").onclick = () => {
    const gap = $$("[data-can]").findIndex((c) => !c.checked),
      l = levels[gap < 0 ? 4 : gap];
    $("#suggestion31").innerHTML =
      `<p>${gap < 0 ? "Try the B2 final challenge. If you can already defend a nuanced position, compare two sources in C1." : "Your first unchecked task appears in " + l + ". Start there and adjust if it feels too easy or too hard."}</p>${link(gap < 0 ? lab(modules.at(-1)) : href(l), l + " · " + names[l])}${gap<0?link(href("C1"),"Try C1"):""}`;
  };
}
const projects = {
  "Pre-A1": [
    "At the station",
    "Ask a stranger where the station is. They point left. Thank them and say goodbye.",
    "A greeting · a question with wo · a polite ending",
    "Guten Tag! Wo ist der Bahnhof? Links? Danke! Auf Wiedersehen!",
  ],
  A1: [
    "Change an invitation",
    "A friend invites you to dinner on Friday. You work late. Decline and offer a different day and time.",
    "A reason · a day with am · a time with um",
    "Am Freitag arbeite ich bis acht. Leider kann ich nicht kommen. Hast du am Samstag um sechs Zeit?",
  ],
  A2: [
    "Move a meeting",
    "Your train has been cancelled. Text a colleague, give a reason and ask for a call if the new time works.",
    "A reason with weil · a new time · a conditional request",
    "Ich komme später, weil mein Zug ausfällt. Können wir uns um drei treffen? Wenn das klappt, ruf mich bitte an.",
  ],
  B1: [
    "Brief your team",
    "A trial cut waiting times from 20 to 12 minutes but raised costs. Summarize this for colleagues and recommend a next step.",
    "Both findings · a contrast · a reasoned recommendation",
    "Laut dem Bericht sank die Wartezeit von zwanzig auf zwölf Minuten. Die Kosten stiegen jedoch. Ich würde den Versuch verlängern, um die Ausgaben genauer zu prüfen.",
  ],
  B2: [
    "Negotiate a pilot",
    "In a voluntary survey, 28 of 40 staff supported remote work. There are 300 employees. Write to management proposing a trial without overstating the evidence.",
    "Accurate denominator · a limitation · a testable condition and review date",
    "Von den vierzig Befragten befürworteten achtundzwanzig die Arbeit im Homeoffice. Wegen der freiwilligen Teilnahme ist das Ergebnis nur bedingt auf die gesamte Belegschaft übertragbar. Wir könnten einen Versuch starten, sofern wir nach drei Monaten die Erreichbarkeit und die Zufriedenheit aller Beschäftigten auswerten.",
  ],
};
function workshop(m, modules, study) {
  const l = m.level,
    stage = study.stages.find((x) => x.l === l),
    start = stage.items[m.first - 1],
    next = modules[modules.indexOf(m) + 1];
  const state = saved(m),
    plan = m.final
      ? projects[l]
      : [
          "Make it your own",
          m.prompt,
          "Check the meaning, verb position and ending. Then say your answer aloud.",
          m.model,
        ];
  const previous =
    typeof state.draft === "string" ? state.draft.slice(0, 2000) : "";
  const options = shuffle([m.de, m.error]);
  root.innerHTML =
    sectionHead(
      l +
        " · Module " +
        m.number +
        (m.final ? " · Final project" : " · Challenge"),
      m.title,
      m.goal,
    ) +
    `<div class="actions">${link(href(l), l + " modules")}<a href="${start.url}">Review lesson ${m.first} · ${h(start.title)}</a></div>
 <div class="lab31"><section class="paper">${over("01  /  Find the error")}<h2>Which sentence works?</h2><p>${h(m.en)}</p>${listenEnglish(m.en)}<div id="fix31"></div><div id="sound31" hidden><p lang="de"><b>${h(m.de)}</b></p><div class="actions">${listen(m.de, "Listen", "normal")}${listen(m.de, "Slow", "slow")}<button id="again31">Try again</button></div></div></section>
 <section class="paper">${over("02  /  Word order")}<h2>Rebuild the sentence</h2><p>Choose words in the model’s order. Other word orders may also work.</p><div class="tokens31" id="pool31" lang="de"></div><p lang="de" class="line31" id="sentence31" aria-live="polite"></p><div class="actions"><button id="undo31">Undo</button><button id="clear31">Clear</button><button class="primary" id="order31">Check order</button></div><p id="orderResult31" role="status"></p></section>
 ${m.final ? `<section class="paper">${over("03  /  Rehearsal")}<h2>Change the situation</h2><p>${h(m.prompt)}</p><details><summary>Compare your spoken reply</summary><p lang="de">${h(m.model)}</p>${listen(m.model)}</details></section>` : ""}
 <section class="paper">${over(m.final ? "04  /  Final project" : "03  /  Independent reply")}<h2>${h(plan[0])}</h2><label for="draft31">${h(plan[1])}</label>${listenEnglish(plan[1], "Hear the task")}<textarea id="draft31" lang="de" rows="4" maxlength="2000">${h(previous)}</textarea><p class="fine" id="save31" role="status">Drafts stay in this browser. Use imaginary names and details.</p>
 <button class="primary" id="compare31">Compare my reply</button><div id="model31" hidden><h3>One possible answer</h3><p lang="de">${h(plan[3])}</p>${listen(plan[3], "Hear the reply")}<p>${h(plan[2])}</p><label><input id="review31" type="checkbox" ${reviewed(m) ? "checked" : ""}> I compared my answer and said it aloud.</label><p class="fine">This is a self-review. Your writing and pronunciation are not automatically graded.</p></div>
 <div class="actions">${link(next ? lab(next) : href("C1"), next ? "Next · " + next.title : "Continue to C1")}${link(campus + "?review=1", "Mistake notebook")}</div></section></div>`;
  let last = JSON.stringify(state);
  function save() {
    if (JSON.stringify(saved(m)) !== last) {
      $("#save31").textContent =
        "This challenge changed in another tab. Copy your draft before refreshing.";
      return false;
    }
    if (!set(key(m), state)) {
      $("#save31").textContent =
        "Could not save. Copy your reply before leaving.";
      return false;
    }
    last = JSON.stringify(state);
    return true;
  }
  function retry() {
    $("#sound31").hidden = true;
    bindQuestions(
      $("#fix31"),
      [
        {
          prompt: "Choose the correct German.",
          options,
          correct: options.indexOf(m.de),
          feedback: m.tip,
        },
      ],
      {},
      (i, j) => {
        state.miss = options[j] !== m.de;
        save();
        logEvent("challenge:" + m.id);
        $("#sound31").hidden = false;
      },
    );
    $("#fix31 .choices").lang = "de";
  }
  retry();
  $("#again31").onclick = () => {
    retry();
    $("#fix31 button").focus();
  };
  const tokens = m.de.split(" ");
  let bag = shuffle(tokens);
  if (bag.join(" ") === m.de) bag.push(bag.shift());
  const stack = [];
  $("#pool31").innerHTML = bag
    .map((w, i) => `<button data-word="${i}">${h(w)}</button>`)
    .join("");
  const line = () => stack.map((i) => bag[i]).join(" ");
  function draw() {
    $("#sentence31").textContent = line() || "…";
    $$("[data-word]").forEach((b, i) => (b.disabled = stack.includes(i)));
    $("#order31").disabled = stack.length !== bag.length;
    $("#clear31").disabled = $("#undo31").disabled = !stack.length;
    $("#orderResult31").textContent = "";
  }
  $$("[data-word]").forEach(
    (b, i) =>
      (b.onclick = () => {
        stack.push(i);
        draw();
        ($("#pool31 button:enabled") || $("#order31")).focus();
      }),
  );
  $("#undo31").onclick = () => {
    stack.pop();
    draw();
  };
  $("#clear31").onclick = () => {
    stack.length = 0;
    draw();
  };
  draw();
  $("#order31").onclick = () => {
    const ok = line() === m.de,
      at = tokens.findIndex((w, i) => bag[stack[i]] !== w);
    $("#orderResult31").textContent = ok
      ? "That matches the model. Now change one detail."
      : "The first difference is at word " +
        (at + 1) +
        ". The model uses “" +
        tokens[at] +
        "”. " +
        m.tip;
    state.orderMiss = !ok;
    save();
    logEvent("order:" + m.id);
  };
  const draft = $("#draft31"),
    check = $("#review31");
  $("#compare31").disabled = !previous.trim();
  draft.oninput = () => {
    state.draft = draft.value;
    check.checked = state.reviewed = false;
    $("#model31").hidden = true;
    $("#compare31").disabled = !draft.value.trim();
    if (save()) $("#save31").textContent = "Draft saved in this browser.";
  };
  $("#compare31").onclick = () => {
    $("#model31").hidden = false;
    $("#model31").scrollIntoView({ block: "nearest" });
    check.focus({ preventScroll: true });
  };
  check.onchange = () => {
    state.reviewed = check.checked;
    if (save()) {
      if (check.checked) logEvent("reviewed:" + m.id);
      $("#save31").textContent = check.checked
        ? "Self-review saved."
        : "Self-review removed.";
    } else check.checked = false;
  };
}
async function notebook(study, modules) {
  const keys = records(),
    a = activity(),
    rows = [],
    vocab = [],
    examsDone = [];
  const add = (type, title, url, note = "") =>
    rows.push({ type, title, url, note });
  const needs = (s) => keys.some((k) => k.startsWith(s));
  const [scenes, reading, listening, words, ref] = await Promise.all([
    data("scenarios"),
    needs("answer-v10:") && data("reading-v10"),
    needs("answer-v10:") && data("listening-v10"),
    needs("review:") && data("lexicon.v2"),
    (needs("review:") || needs("gram:")) && data("reference.v2"),
  ]);
  for (const u of [
    ...study.all,
    ...seminars.filter(u=>u.level!=="C1"),
    ...scenes.flatMap((s) =>
      s.rounds.map((r, i) => ({
        id: s.id + "-" + (i + 1),
        title: s.title + " · round " + (i + 1),
        url: base + "scenarios/?id=" + s.id + "&round=" + (i + 1),
        scene: true,
      })),
    ),
  ]) {
    const misses = Object.values(recall(u.id).items).filter((r) => r.miss);
    if (misses.length)
      add(
        u.scene ? "Conversation" : "Lesson",
        u.title,
        u.url,
        misses.some((r) => r.due <= Date.now())
          ? "Due now · use the review session above"
          : "Try again after a break. A later independent answer clears the reminder.",
      );
  }
  for (const [type, pack] of [
    ["Reading", reading],
    ["Listening", listening],
  ])
    for (const x of pack?.items || []) {
      const n = x.questions.filter((q, i) => {
        const answer = get("answer-v10:" + x.id + ":" + i);
        return q.options.includes(answer) && q.answer !== answer;
      }).length;
      if (n)
        add(
          type,
          x.level + " · " + x.title,
          base + type.toLowerCase() + "/?level=" + x.level + "&item=" + x.id,
          n + " to retry · check the clue, then try again.",
        );
    }
  for (const g of ref?.grammar || []) {
    if (get("gram:order:" + g.id, {}).miss === true)
      add(
        "Grammar",
        g.level + " · " + g.title + " · Word order",
        base + "grammar/?level=" + g.level + "#" + g.id,
        "Rebuild the sentence using the English cue.",
      );
    const v = get("gram:" + g.id, {})[0];
    if (
      Number.isInteger(v) &&
      g.practice?.options[v] &&
      v !== g.practice.correct
    )
      add(
        "Grammar",
        g.level + " · " + g.title,
        base + "grammar/?level=" + g.level + "#" + g.id,
        "Read the explanation, then retry the question.",
      );
  }
  for (const x of [...(words?.entries || []), ...(ref?.sentences || [])]) {
    const r = get("review:" + x.id, {}),
      url = base + "practice/?card=" + encodeURIComponent(x.id);
    if (r.missed === true)
      add(
        "Vocabulary",
        x.de,
        url,
        "Recall the meaning before turning the card.",
      );
    if (r.box && Number.isFinite(r.due) && r.due <= Date.now())
      vocab.push({ x, url });
  }
  for (const l of levels.slice(1,-1)) {
    const misses = get("gym-misses:" + l, []);
    if (misses.length)
      add(
        "Gym",
        l + " · " + misses.length + " missed exercises",
        base + "gym/?level=" + l + "&missed=1",
        "Correct answers remove exercises from this list.",
      );
  }
  for (const m of modules)
    if (saved(m).miss || saved(m).orderMiss)
      add(
        "Challenge",
        m.level + " · " + m.title,
        lab(m),
        [
          saved(m).miss ? "Correct the sentence" : "",
          saved(m).orderMiss ? "Rebuild the model" : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
  const complete = modules.filter(reviewed).length;
  const dayCount = new Set(
    keys
      .filter((x) => /^event:\d{4}-\d\d-\d\d:/.test(x))
      .map((k) => k.split(":")[1]),
  ).size;
  const l = activeLevel();
  for (const k of keys.filter((k) => k.startsWith("certification:"))) {
    const v = get(k, {});
    if (["expired", "submitted"].includes(v.status) && v.version === 1)
      examsDone.push(k);
  }
  const badges = [
    study.complete > 0 && "First lesson completed",
    a.later > 0 && "Recalled on a later review",
    dayCount >= 7 && "Studied on seven days",
    complete > 0 && "First reply self-reviewed",
  ].filter(Boolean);
  root.innerHTML =
    sectionHead(
      "Progress · On this device",
      "Mistake notebook",
      "Return to an answer you missed or used help with. A retry updates your practice record. It never changes a submitted exam score.",
    ) +
    `<section class="paper"><h2>Ready for review</h2><p>${a.due.length} lesson and conversation checks · ${vocab.length} vocabulary cards · ${applicationStats().due.length} independent exercises due</p><div class="actions">${a.due.length ? link(base + "scenarios/?review=1", "Review due checks") : ""}${vocab.length ? link(vocab[0].url, "Review a due word") : ""}${link(campus, "Academy modules")}</div></section>
 ${reviewApplications(study)}
 <section class="paper"><h2>Practise again</h2><p class="fine">Lessons and conversations return after ten minutes. Other items show your latest checked answer.</p>${rows.length ? `<label>Filter by skill<select id="type31"><option>All</option>${[...new Set(rows.map((r) => r.type))].map((s) => `<option>${s}</option>`).join("")}</select></label>` : ""}<div id="miss31"></div></section>
 <section class="paper"><h2>Your evidence</h2><p>${a.seen} lessons and conversations opened · ${a.total} checks attempted · ${a.correct} correct · ${a.later} correct on a later review</p><p>${study.complete} lessons marked complete · ${complete} challenges self-reviewed · ${dayCount} days with recorded study</p>${badges.map((b) => `<span class="award31">${icon("check")} ${b}</span>`).join("")}<p class="fine">Repeated checks count as attempts. These milestones do not assign a CEFR level.</p></section>
 <section class="paper"><h2>Preparing for an exam</h2>
 <p>${examsDone.length} submitted or expired records across levels, including practice. Review the result for each skill before starting another set.</p>
 <details id="skills31"><summary>${l} · Check my four skills</summary><div id="evidence31" role="status"></div></details>
 <div class="actions">${link(exams(l), l + " practice")}${link(campus+"?papers=B1","B1–C1 papers")}${l.startsWith("A") ? link(base + "certification/dashboard/?level=" + l, "Review " + l + " results") : ""}${link(base + "planner/", "Set a study goal")}</div></section>`;
  let loaded = false;
  $("#skills31").ontoggle = async () => {
    if (!$("#skills31").open || loaded) return;
    const box = $("#evidence31");
    box.textContent = "Checking local practice…";
    loaded = true;
    try {
      const skills = ["Reading", "Listening", "Writing", "Speaking"];
      const focus = [
        "Find the exact sentence that supports your answer.",
        "Listen once without a transcript, then replay the clue.",
        "Cover each task point and check your register and verb endings.",
        "Speak without the model. Check clarity, detail and a follow-up question.",
      ];
      const evidence = await Promise.all(
        skills.map(async (skill, i) => {
          const source = await data(skill.toLowerCase() + "-v10");
          const units = source.items.filter((x) => x.level === l);
          const count = units.filter(
            (x) => get("lesson:v10:" + x.id, false) === true,
          ).length;
          return {
            skill,
            count,
            total: units.length,
            tip: focus[i],
            url: base + skill.toLowerCase() + "/?level=" + l,
          };
        }),
      );
      const next = evidence.reduce((a, b) =>
        a.count / a.total <= b.count / b.total ? a : b,
      );
      box.innerHTML = `<p>${next.count === next.total ? "You marked all four collections complete. Test yourself with a new timed task." : "Next suggestion · " + next.skill + ". This is one of your least practised skills by completion rate."}</p><ul>${evidence.map((x) => `<li><a href="${x.url}">${x.skill}</a> · ${x.count}/${x.total} marked complete. ${x.tip}</li>`).join("")}</ul><p class="fine">These are activity counts from the skill studios. They cannot predict a pass or measure fluency.</p>`;
    } catch {
      loaded = false;
      box.textContent =
        "The skill lists could not load. Close and reopen to retry.";
    }
  };
  function render() {
    const type = $("#type31")?.value || "All";
    $("#miss31").innerHTML = rows.length
      ? rows
          .filter((r) => type === "All" || r.type === type)
          .map(
            (r) =>
              `<a class="miss31" href="${h(r.url)}"><div>${over(r.type)}<b>${h(r.title)}</b><small>${h(r.note)}</small></div>${arrow}</a>`,
          )
          .join("")
      : `<p>No missed items saved yet. Check a reading answer or try a module to get started.</p>${link(base + "reading/?level=" + l, "Open reading")}`;
  }
  if ($("#type31")) $("#type31").onchange = render;
  render();
}
