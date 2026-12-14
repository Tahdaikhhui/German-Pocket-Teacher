const assert = require("node:assert/strict");
const tasks = require("../data/apply.json");
const orientation = require("../data/orientation.json");
const papers = require("../data/practice-papers.json");
module.exports = async (browser, root, engine) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 826 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(18000);
  const click = (sel) => p.locator(sel).first().click();
  const go = (path) => p.goto(root + path);
  const item = (k) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem("pocket2:" + k)), k);
  const age = async (k, prop, ms) =>
    p.evaluate(
      ([k, prop, ms]) => {
        const key = "pocket2:" + k,
          row = JSON.parse(localStorage.getItem(key));
        row[prop] = Date.now() - ms;
        localStorage.setItem(key, JSON.stringify(row));
      },
      [k, prop, ms],
    );
  const noOverflow = async () =>
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
      p.url(),
    );
  try {
    await p.addInitScript(() =>
      localStorage.setItem("pocket2:welcome-seen", "true"),
    );
    await go("");
    await click('.start31 a[href*="place="]');
    await click("#ed-begin");
    for (const [i, q] of orientation.A1.entries()) {
      if (i === 1) {
        await p.reload();
        await click("#ed-listen");
        await p.waitForSelector("#ed-listen[data-active]");
        await click(".ed-script summary");
      }
      await click('.ed-options input[value="' + q.correct + '"]');
      await click("#ed-confirm");
    }
    await p.waitForSelector(".ed-options[data-index='0']");
    for (let i = 0; i < 4; i++) await click("#ed-skip");
    await p.waitForSelector("#ed-plan");
    assert.equal((await item("atlas:starting-point")).level, "A2");
    assert.equal(await item("atlas:v20:plan"), null);
    assert.ok((await p.textContent(".ed-room")).includes("3 of 4 independent"));
    await noOverflow();
    await click("#ed-plan");
    assert.equal((await item("atlas:v20:plan")).level, "A2");
    await go("");
    await click('.daily-items input[value="lesson"]');
    assert.equal(await item("lesson:A2-01"), null);
    await noOverflow();
    await go("planner/");
    await p.waitForSelector('[data-plan-step="lesson"]:checked');
    await go("pre-a1/?unit=start-01");
    await click("#apply-task [data-model]");
    assert.equal((await item("atlas:apply:start-01")).miss, true);
    await go("academy/?review=1");
    await p.waitForSelector('a[href*="unit=start-01#apply-task"]');
    await go("lessons/A1-01/");
    await p.fill("#apply-task input", tasks["A1-01"].answers[0]);
    await click("#apply-task button.primary");
    assert.equal((await item("atlas:apply:A1-01")).streak, 1);
    await go("courses/C1/?lesson=1&step=phrases");
    await p.fill("#apply-task input", "noch nicht");
    await click("#apply-task button.primary");
    const k = "atlas:apply:C1-01";
    assert.ok((await item(k)).miss);
    await p.fill("#apply-task input", tasks["C1-01"].answers[0]);
    await click("#apply-task button.primary");
    assert.ok((await item(k)).miss);
    await age(k, "due", 1000);
    await go("academy/?review=1");
    await click('a[href*="C1/"][href*="#apply-task"]');
    await p.fill("#apply-task input", tasks["C1-01"].answers[0]);
    await click("#apply-task button.primary");
    assert.equal((await item(k)).streak, 1);
    await noOverflow();
    const code = "B1-1",
      paper = papers[code];
    await go("academy/?papers=B1");
    await click('.ed-papers a[href*="paper=B1-1"]');
    await click("#ed-free");
    for (let i = 0; i < 8; i++) {
      if (i === 4) {
        await click("#ed-forward");
        await click("#ed-slow");
        await p.waitForSelector("#ed-slow[data-active]");
        await click(".ed-script summary");
        await p.waitForSelector(".ed-script[open]");
      }
      await click(
        '.ed-options input[name="q' +
          i +
          '"][value="' +
          paper.questions[i].correct +
          '"]',
      );
    }
    await click("#ed-forward");
    const draft = "Ich komme später. <b>Text</b>";
    await p.fill("#ed-writing", draft);
    await p.reload();
    await p.waitForSelector("#ed-writing");
    assert.equal(await p.inputValue("#ed-writing"), draft);
    await click("#ed-forward");
    await p.fill("#ed-speaking", "Mein Vorschlag");
    await click("#ed-submit");
    await click("#ed-final");
    await p.waitForSelector(".ed-scores");
    assert.deepEqual(
      (await p.locator(".ed-scores strong").allTextContents()).slice(0, 2),
      ["4 / 4", "4 / 4"],
    );
    assert.match(await p.textContent(".ed-scores"), /Transcript used/);
    assert.equal(await p.locator("p.ed-source b").count(), 0);
    await click("[data-checkpoint='0']");
    await p.reload();
    await p.waitForSelector("[data-checkpoint='0']:checked");
    await noOverflow();
    await go("academy/?papers=C1&paper=C1-2");
    await click("#ed-timed");
    await p.waitForSelector("#ed-clock");
    await age("atlas:paper:C1-2", "start", 46 * 60000);
    await p.reload();
    await p.waitForSelector(".ed-scores");
    assert.equal((await item("atlas:paper:C1-2")).state, "expired");
    await noOverflow();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "placement, opt-in planning, typed recall, saved drafts, keys, review and timer expiry",
    );
  } finally {
    await p.close();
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
