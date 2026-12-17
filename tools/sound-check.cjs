// Run from the parent checkout as described in tools/README.md.
const { chromium, webkit, firefox } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("fs");
const root =
  process.env.ACADEMY_URL || "http://127.0.0.1:8321/German-Pocket-Teacher/";
(async () => {
  const engine = process.env.ENGINE || "chromium";
  const b = await { chromium, webkit, firefox }[engine].launch(
    engine === "chromium"
      ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }
      : {},
  );
  const p = await b.newPage({ viewport: { width: 360, height: 830 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  p.setDefaultTimeout(12000);
  const go = async (path) => {
    await p.goto(root + path);
    await p.waitForSelector(".mast");
  };
  const click = async (sel) => p.locator(sel).first().click();
  const playing = () => p.waitForSelector('[data-playing="playing"]');
  const stop = async () => {
    assert(await p.isHidden(".player"));
    await p.keyboard.press("Escape");
    await p.waitForSelector(".player[hidden]", { state: "attached" });
  };
  const playStop = async (sel) => {
    await click(sel);
    await playing();
    await stop();
  };
  const width = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  for (const page of [
    "domains",
    "patterns",
    "gym",
    "listening",
    "certification/mock/?level=A1&test=3",
  ]) {
    await go(page.includes("?") ? page : page + "/");
    const r = await p.evaluate(async (page) => {
      const base = new URL("/German-Pocket-Teacher/js/", location.origin);
      const { resolveAudio } = await import(base + "study-audio.js");
      const { data } = await import(base + "core.js");
      const { linesOf, challenge } = await import(base + "ear-training.js");
      const result = {},
        issues = [];
      function check(name, arr, lang = "de") {
        const missing = arr.filter((t) => !resolveAudio(t, lang));
        if (missing.length)
          issues.push([name, missing.length, missing[0]?.slice(0, 50)]);
        result[name] = arr.length;
      }
      if (page === "domains") {
        const ds = (await data("domains-v14")).domains,
          rows = ds.flatMap((d) => d.sentences.map((r) => r.de));
        check("domain sentences", rows);
        check(
          "domain readings",
          ds.map((d) => d.reading.de),
        );
        check(
          "domain listening",
          ds.map((d) => d.listening.de),
        );
        check(
          "glossary",
          ds.flatMap((d) => d.glossary.map((r) => r.de)),
        );
        result.joined = rows.filter(
          (t) => resolveAudio(t)?.length === 2,
        ).length;
      } else if (page === "patterns")
        check(
          "patterns",
          (await data("patterns-v10")).items.map((x) => x.de),
        );
      else if (page === "gym") {
        for (const l of ["A1", "A2", "B1", "B2"]) {
          const q = (await data("gym-" + l)).questions;
          check("gym " + l, [
            ...new Set(q.map((q) => q.german).filter(Boolean)),
          ]);
        }
      } else if (page === "listening") {
        const f = await data("foundation-v16"),
          lessons = (await data("lessons.v2")).units;
        const l = (await data("listening-v10")).items,
          r = (await data("reading-v10")).items;
        const pairs = lessons.flatMap((u) =>
          [u.example, u.extra, ...u.reading, ...u.vocabulary].filter(Boolean),
        );
        for (const lang of ["de", "en"]) {
          check(
            "lesson " + lang,
            pairs.map((x) => x[lang]),
            lang,
          );
          check(
            "foundation " + lang,
            f.units
              .flatMap((x) => [x.listening, ...x.vocab, ...x.examples])
              .map((x) => x[lang]),
            lang,
          );
          check(
            "reading + listening " + lang,
            l.concat(r).map((x) => x[lang]),
            lang,
          );
        }
        check(
          "writing",
          (await data("writing-v10")).items.map((x) => x.modelDe),
        );
        check(
          "speaking",
          (await data("speaking-v10")).items.map((x) => x.helpDe),
        );
        const deep = await data("deep-skills");
        check(
          "four skills",
          deep.flatMap((x) => [
            x.reading,
            x.listening,
            x.writingModel,
            x.speakingFrame,
          ]),
        );
        check(
          "replay clues",
          l.flatMap((x) => x.questions.map((q) => linesOf(x.de)[q.evidence])),
        );
        const lines = [
          ...lessons.flatMap((u) => u.reading.map((r) => r.de)),
          ...l.concat(r).flatMap((x) => linesOf(x.de)),
          ...f.units.flatMap((x) => linesOf(x.listening.de)),
        ];
        check("line practice", lines);
        lines.forEach((line, i) => {
          const c = challenge(line, i);
          if (!c || c.before + c.word + c.after !== line)
            issues.push(["gap", line]);
        });
      } else {
        const models = [];
        for (const l of ["a1", "a2"])
          for (let n = 1; n <= 50; n++) {
            const id = l + "-" + n;
            const m = await data("exams/" + id);
            models.push("@model/" + id + "\n" + m.spM.trim());
          }
        check("speaking models", models);
      }
      return { result, issues };
    }, page);
    console.log(page, JSON.stringify(r));
    if (r.issues.length) errors.push(...r.issues);
  }
  await go("listening/?level=A1");
  await click(".v10-study>summary");
  await click("[data-play]");
  await playing();
  assert(await p.isHidden(".player"));
  await click("[data-play]");
  await p.waitForSelector('[data-play][data-playing="paused"]');
  await click("[data-play]");
  await playing();
  await click("#settingsButton");
  await click(".sound-toggle");
  const pos = () =>
    p.evaluate(async () =>
      (await import("/German-Pocket-Teacher/js/study-audio.js")).position(),
    );
  let x = await pos();
  assert(x.paused);
  await p.waitForTimeout(320);
  assert.equal((await pos()).time, x.time);
  await p.locator(".sound-time input").press("End");
  await p.locator(".sound-time input").press("ArrowLeft");
  assert((await pos()).time > x.time);
  await click(".sound-restart");
  assert((await pos()).time < 0.9);
  await click("[data-slow]");
  await playing();
  const y = await pos();
  assert(y.duration > x.duration * 1.1);
  console.log("normal, slow", x.duration, y.duration);
  await width();
  await stop();
  await click("[data-answer]");
  await click("[data-submit-answer]");
  await playStop(".hear-evidence");
  await click(".repeat-check");
  assert.equal(await p.locator("[data-answer]").first().isDisabled(), false);
  await click(".ear>summary");
  await playStop("[data-line]");
  await click("[data-next]");
  await playStop("[data-slowl]");
  await width();
  await click(".v10-study>summary");
  await go("lessons/A1-01/");
  await click(".ear>summary");
  await click("[data-line]");
  await playing();
  await click(".ear>summary");
  await p.waitForSelector(".player[hidden]", { state: "attached" });
  await click(".ear>summary");
  await p.fill(".ear-form input", "falsch");
  await click(".ear-form button");
  assert((await p.innerText(".ear-result")).includes("slow"));
  await p.fill(".ear-form input", "Koenig");
  await click(".ear-form button");
  assert((await p.innerText(".ear-result")).includes("accepted"));
  await click("[data-next]");
  await p.reload();
  await click(".ear>summary");
  assert((await p.innerText("[data-counter]")).includes("2 of 2"));
  await click("[data-prev]");
  assert((await p.innerText("[data-counter]")).includes("Practised"));
  await width();
  await go("pre-a1/?unit=start-01");
  await click(".ear>summary");
  await playStop("[data-slowl]");
  await width();
  await go("reading/?level=B2");
  await click(".v10-study>summary");
  await click(".ear>summary");
  await playStop("[data-line]");
  await width();
  await go("patterns/?level=A2");
  await playStop("[data-say]");
  await go("domains/?level=B2");
  const sentence = await p.evaluate(async () => {
    const { data } = await import("/German-Pocket-Teacher/js/core.js");
    const { playStudyClip, resolveAudio } =
      await import("/German-Pocket-Teacher/js/study-audio.js");
    const rows = (await data("domains-v14")).domains.at(-1).sentences;
    const key = rows.find((x) => resolveAudio(x.de)?.length === 2).de;
    return playStudyClip(key, "de");
  });
  assert(sentence);
  await p.waitForSelector(".player[data-phase=playing]",{state:"attached"});
  await stop();
  console.log("UI checks complete", errors);
  await b.close();
  if (errors.length) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
