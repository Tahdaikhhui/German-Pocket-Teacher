const assert = require("node:assert/strict");
const units = require("../data/seminars.json");

module.exports = async (browser, root, engine) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 812 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(18000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const go = async (path) => page.goto(root + path);
  const click = (s) => page.locator(s).first().click();
  const open = async (path) => {
    await go(path);
    await page.waitForSelector(".seminar");
  };
  const read = (key) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem("pocket2:" + k)), key);
  const [r, l] = units["C1-01"].questions;
  try {
    await page.addInitScript(() =>
      localStorage.setItem("pocket2:welcome-seen", "true"),
    );
    await go("");
    await page.waitForSelector("#gpt-start");
    await click(".station[data-stage=C1]");
    await page.waitForSelector(".sem-group");
    assert.equal(await page.locator(".sem-item").count(), 40);
    await page.fill("#seminar-find", "archive");
    assert.equal(await page.locator(".sem-item:visible").count(), 1);
    await page.fill("#seminar-find", "");
    await click(".sem-item");
    await click(
      '[data-step-panel="0"] [data-opt="' + ((r.correct + 1) % 3) + '"]',
    );
    assert.equal((await read("recall:C1-01")).items[0].miss, true);
    await click('[data-step-panel="0"] [data-opt="' + r.correct + '"]');
    assert.match(
      await page.locator(".sem-feedback").first().innerText(),
      /Richtig/,
    );
    await click("#sem-forward");
    await click('[data-seminar-play="normal"]');
    await page.waitForSelector(".player[data-phase=playing]",{state:"attached"});
    assert.ok(await page.isHidden(".player"));
    await page.keyboard.press("Escape");
    await click('[data-step-panel="1"] [data-opt="' + l.correct + '"]');
    await click("#sem-forward");
    await page.locator(".sem-gap input").first().fill(r.phrase);
    await click(".sem-gap .primary");
    assert.equal(await read("atlas:expression:C1-01:0"), true);
    await click("#sem-forward");
    assert.ok(await page.locator("#sem-complete").isDisabled());
    const draft = "Die zweite Wartezeit fehlt noch. <Text> & Prüfung.";
    await page.fill("#sem-draft", draft);
    await page.reload();
    assert.equal(await page.inputValue("#sem-draft"), draft);
    await click("#sem-model summary");
    for (const f of await page.locator("[data-self]").all()) await f.check();
    await click("#sem-complete");
    assert.equal(await read("lesson:C1-01"), true);
    await go("academy/?review=1");
    await page.waitForSelector('#miss31 a[href*="C1/"]');
    await page.evaluate(() => {
      const key = "pocket2:recall:C1-01",
        v = JSON.parse(localStorage.getItem(key));
      v.items["0"].due = 1;
      localStorage.setItem(key, JSON.stringify(v));
    });
    await go("scenarios/?review=1");
    await page.waitForSelector("#scene-options");
    assert.equal(await page.locator("#app h1").innerText(), r.prompt);
    await click('[data-choice="' + r.correct + '"]');
    assert.equal((await read("recall:C1-01")).items[0].miss, false);
    await go("planner/");
    await page.selectOption("#v20Level", "C1");
    await click("#v20PlanForm button");
    await page.waitForSelector('#v20Today a[href*="/courses/C1/?lesson=2"]');
    await go("");
    await page.waitForSelector('#gpt-start[href*="/courses/C1/?lesson=2"]');
    await click("#atlasSearchButton");
    await page.fill("#atlasGlobalQuery", "A shorter wait");
    await page.waitForSelector('.atlas-result[href*="C1/?lesson=1"]');
    await open("courses/C1/?practice=phrases");
    await page.selectOption("#sem-filter", "weak");
    assert.match(await page.locator("#sem-deck .eyebrow").innerText(), /79/);
    await open("courses/C1/?lesson=40&step=listen");
    await click('[data-seminar-play="slow"]');
    await page.waitForSelector(".player[data-phase=playing]",{state:"attached"});
    assert.ok(await page.isHidden(".player"));
    await click("#transcript summary");
    assert.equal(
      await page.locator("#transcript p").innerText(),
      units["C1-40"].questions[1].text,
    );
    await click('[data-step="3"]');
    await page.waitForSelector(".player[hidden]",{state:"attached"});
    await open("academy/?level=C1");
    for (const level of ["B1", "B2"]) {
      await go("courses/" + level + "/");
      await click('a[href*="workshop=all"]');
      await page.waitForSelector(".sem-item");
      assert.equal(await page.locator(".sem-item").count(), 4);
      await click(".sem-item");
      await page.waitForSelector(".sem-question");
      assert.equal(
        await page.locator(".sem-question h2").first().innerText(),
        units[level + "-W1"].questions[0].prompt,
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "C1, workshops, playback, review, draft, phrase practice, completion, planner and search",
    );
  } finally {
    await page.close();
  }
};
if (require.main === module)
  (async () => {
    const engine = process.env.ENGINE || "chromium";
    const browser = await require("playwright")[engine].launch({
      executablePath: process.env.CHROME_PATH,
    });
    try {
      await module.exports(
        browser,
        process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/",
        engine,
      );
    } finally {
      await browser.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
