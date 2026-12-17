const engines = require("playwright"),
  assert = require("node:assert/strict");
const root =
    process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/",
  engine = process.env.ENGINE || "chromium";
const modules = require("../data/academy.json").modules;
(async () => {
  const b = await engines[engine].launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const p = await b.newPage({
        viewport: { width: 360, height: 780 },
        reducedMotion: "reduce",
      }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(20000);
    const go = (path) => p.goto(root + path);
    const click = (sel) => p.locator(sel).first().click();
    const play = async (sel) => {
      await click(sel);
      await p.waitForSelector(".player[data-phase=playing]",{state:"attached"});
    assert.ok(await p.isHidden(".player"));
    };
    await go("academy/?start=1");
    await click('[data-can="0"]');
    await click("#suggest31");
    await p.waitForSelector('#suggestion31 a[href*="level=A1"]');
    await go("planner/");
    await p.selectOption("#v20Minutes", "20");
    await p.selectOption("#v20Level", "B2");
    await p.locator("#v20PlanForm button").first().click();
    await p.waitForSelector("#v20PlanStatus:not(:empty)");
    // Hold the home module so the first painted link can be tested independently.
    let resume;
    const gate = new Promise((resolve) => {
      resume = resolve;
    });
    const homeModule = "**/js/home-v20.js*";
    await p.route(homeModule, async (route) => {
      await gate;
      await route.continue();
    });
    await p.goto(root, { waitUntil: "commit" });
    try {
      const picker = p.locator("[data-course-picker]");
      await picker.waitFor({ state: "visible" });
      assert.equal(await p.locator("#gpt-start").count(), 0);
      assert.match(await picker.getAttribute("href"), /academy\/$/);
    } finally {
      resume();
    }
    await p.waitForSelector("#gpt-start");
    await p.unroute(homeModule);
    await p.waitForSelector(".day31");
    assert.match(await p.getAttribute("#gpt-start", "href"), /B2-01/);
    assert.match(
      await p.getAttribute('#skills a[href*="certification"]', "href"),
      /advanced\/\?level=B2/,
    );
    for (const m of modules.filter((x) => x.final)) {
      await go("academy/?lab=" + m.id);
      await p.waitForSelector("#pool31 button");
      assert.equal(await p.locator("#fix31 [data-a]").count(), 2);
      const correct = p.locator("#fix31 [data-a]").filter({ hasText: m.de });
      await correct.click();
      await click("#fix31 [data-check-q]");
      await p.waitForSelector("#sound31 [data-say]");
      if (m.level === "A1") await play("#sound31 [data-say]");
      for (const word of m.de.split(" ")) {
        const index = await p
          .locator("#pool31 button:enabled")
          .evaluateAll(
            (els, w) => els.findIndex((el) => el.textContent === w),
            word,
          );
        assert(index >= 0);
        await p.locator("#pool31 button:enabled").nth(index).click();
      }
      await click("#order31");
      assert.match(await p.innerText("#orderResult31"), /matches/);
      await p.fill("#draft31", "Grüße aus Köln! <Beispiel> & ß");
      await click("#compare31");
      await click("#review31");
      await p.reload();
      await p.waitForSelector("#draft31");
      assert.equal(
        await p.inputValue("#draft31"),
        "Grüße aus Köln! <Beispiel> & ß",
      );
    }
    for (const width of [320, 360, 390, 414, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 760 });
      const overflow = await p.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
        return document.documentElement.scrollWidth - innerWidth;
      });
      assert(overflow <= 1, "Text zoom overflow at " + width + "px");
    }
    await p.setViewportSize({ width: 360, height: 780 });
    await go("reading/?level=A1");
    await click(".v10-study>summary");
    await click("[data-answer=Austria]");
    await click("[data-submit-answer]");
    assert.match(
      await p.locator(".evidence31 blockquote").first().innerText(),
      /Ich heiße Mia und komme aus Spanien\./,
    );
    await play(".hear-evidence");
    await click("[data-country=Switzerland]");
    assert.match(await p.innerText(".fresh31 [role=status]"), /dative/);
    await go("academy/?review=1");
    await p.waitForSelector('a.miss31[href*="r10-a1-01"]');
    assert.match(await p.innerText("#app"), /5 challenges self-reviewed/);
    await click('a.miss31[href*="r10-a1-01"]');
    await click(".repeat-check");
    await click("[data-answer=Spain]");
    await click("[data-submit-answer]");
    await go("academy/?review=1");
    await p.waitForSelector("#miss31");
    await click("#skills31 summary");
    await p.waitForSelector("#evidence31 li");
    assert.equal(await p.locator("#evidence31 li").count(), 4);
    assert.equal(await p.locator('a.miss31[href*="r10-a1-01"]').count(), 0);
    await go("grammar/?level=A1#g1");
    await click('[data-assemble="g1"]');
    await click(".gram-builder [data-add]");
    assert(await p.locator(".gram-builder [data-remove]").count());
    await go("library/?q=Kopfschmerzen");
    await click("#entry-v10-lex-0003 .word-toggle");
    await p.waitForSelector(
      '#entry-v10-lex-0003 [data-word-audio="Ich habe heute Kopfschmerzen."]',
    );
    await p.waitForSelector(
      '#entry-v10-lex-0003 [data-word-audio="I have a headache today."]',
    );
    // An isolated profile with one missed word exercises the whole retry loop.
    const bank = JSON.parse(
      require("node:zlib").gunzipSync(
        require("node:fs").readFileSync(
          require("node:path").join(__dirname, "../data/gym-A1.json.gz"),
        ),
      ),
    );
    const item = bank.questions.find((q) => q.mode === "meaning" && q.entryId);
    await p.evaluate(
      (id) =>
        localStorage.setItem("pocket2:gym-misses:A1", JSON.stringify([id])),
      item.id,
    );
    await go("academy/?review=1");
    await click('.miss31[href*="gym"]');
    await click('[data-gym-choice="' + item.correct + '"]');
    assert((await p.innerText(".gym-context")).includes(item.context.de));
    await p.waitForSelector('.gym-context [data-speech-pace="slow"]');
    await play(".gym-context [data-say-en]");
    assert.deepEqual(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("pocket2:gym-misses:A1")),
      ),
      [],
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "self-check, B2 planner & routing, five projects with saved drafts, word order, audio, evidence, transfer, correction and dictionary",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
