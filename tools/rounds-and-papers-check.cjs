// Run from the parent of German-Pocket-Teacher with the local test server on port 8321.
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const { gunzipSync } = require("node:zlib");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const engine = process.env.ENGINE || "chromium";
const base = "http://127.0.0.1:8321/German-Pocket-Teacher/";
const data = name => require("../data/" + name + ".json");
const packed = name => JSON.parse(gunzipSync(
  readFileSync(join(__dirname, "../data", name + ".json.gz"))
));
const levels = ["A1", "A2", "B1", "B2"];

async function rounds(p) {
  for (const level of levels) {
    await p.goto(base + "gym/?level=" + level);
    await p.waitForSelector("#gymMode");
    const attempted = () => p.evaluate(l => JSON.parse(
      localStorage.getItem("pocket2:gym-record:" + l) || "{}"
    ).attempted || 0, level);
    for (const mode of ["meaning", "typed", "article"]) {
      await p.selectOption("#gymMode", mode);
      const before = await attempted();
      const size = packed("gym-" + level).questions.filter(q => q.mode === "article").length;
      if (mode === "article") {
        const enabled = await p.locator("#gymSize option:enabled").evaluateAll(opts =>
          opts.map(o => Number(o.value))
        );
        assert.deepEqual(enabled, [10,20,40,60,100].filter(n => n <= size));
      }
      // Exercise all ten questions. Use real pointer clicks at the transition
      // that previously locked the second item. The remaining clicks run in-page.
      for (let i = 0; i < 10; i++) {
        const click = async sel => {
          const button = p.locator(sel).first();
          if (i < 2) await button.click();
          else await button.evaluate(el => el.click());
        };
        if (mode === "typed") {
          await p.locator("#gymTyped").fill("Antwort " + i);
          await click("#gymReveal");
          await click(i % 2 ? "#gymAgain" : "#gymGood");
        } else {
          await click("[data-gym-choice]");
          assert.equal(await p.locator("[data-gym-choice]:enabled").count(), 0);
          await click("#gymContinue");
        }
      }
      await p.waitForSelector("#restartGym");
      assert.equal(await attempted(), before + 10);
      console.log("PASS", level, mode, "10 answers");
    }
    await p.selectOption("#gymMode", "meaning");
    await p.selectOption("#gymSize", "100");
    await p.selectOption("#gymMode", "article");
    const size = Number(await p.inputValue("#gymSize"));
    assert(size > 0 && size <= packed("gym-" + level).questions.filter(q => q.mode === "article").length);
    const before = await attempted();
    await p.click("#gymSkip");
    assert.equal(await attempted(), before);
    await p.locator("[data-gym-choice]").first().click();
    await p.waitForSelector("#gymContinue");
    assert.equal(await attempted(), before + 1);
  }
}

async function papers(p) {
  const library = base + "certification/materials/";
  await p.goto(library);
  await p.waitForSelector("#v17PaperList a");
  assert.equal(await p.locator("#v17PaperList a").count(), 100);
  await p.fill("#v17PaperSearch", "Café");
  assert((await p.locator("#v17PaperList a").count()) > 0);
  await p.goto(library + "?level=A2");
  await p.waitForSelector("#v17PaperList a");
  assert.equal(await p.locator("#v17PaperList a").count(), 50);
  const affected = new Set(["a1-1","a1-2","a2-1","a2-2","a2-4"]);
  let count = 0, tracks = 0;
  for (const {id, level, number} of data("certification-packages").packages) {
    if (engine !== "chromium" && !affected.has(id)) continue;
    const mock = data("exams/" + id);
    await p.goto(library + "?level=" + level + "&test=" + number);
    await p.waitForSelector("#v17ShowAnswers");
    const review = p.locator("#v17AnswerReview");
    assert(await review.isHidden(), id);
    const expected = mock.hoer_tracks.map(t => t.s);
    const result = await p.evaluate(async () => {
      const { resolveAudio } = await import("/German-Pocket-Teacher/js/study-audio.js");
      const transcript = [...document.querySelectorAll("#v17AnswerReview p.cp-source")].map(x => x.textContent);
      return {
        transcript,
        ready: transcript.every(s => resolveAudio(s) && resolveAudio(s, "de", true)),
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.deepEqual(result.transcript, expected, id + " scripts differ");
    assert(result.ready, id + " missing study audio");
    assert(result.overflow <= 1, id + " overflow " + result.overflow);
    if (affected.has(id)) {
      await p.click("#v17ShowAnswers");
      assert(await review.isVisible());
      const full = await p.locator("#v17Materials").textContent();
      for (const s of [mock.lt, mock.lt2, mock.spI, mock.spP, mock.spM])
        if (s) assert(full.includes(s), id + " paper content");
      await p.click("#v17ShowAnswers");
      assert(await review.isHidden());
    }
    count++;
    tracks += expected.length;
  }
  console.log("PASS", count, "candidate papers and", tracks, "listening scripts");
}

(async () => {
  const { counts } = data("catalog.v2");
  assert.equal(counts.entries, packed("lexicon.v2").entries.length);
  assert.equal(counts.lessons, packed("lessons.v2").units.length);
  const browser = await { chromium, firefox, webkit }[engine].launch();
  try {
    const p = await browser.newPage({ viewport: { width: 360, height: 810 }, reducedMotion: "reduce" });
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
    p.setDefaultTimeout(8000);
    await rounds(p);
    await papers(p);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
