const engines = require("playwright"),
  assert = require("node:assert/strict");
const units = require("../data/scenarios.json"),
  engine = process.env.ENGINE || "chromium";
const root =
  process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const draft = "Ich möchte die Änderung bestätigen. Grüße aus Köln! <Text> & ß";
(async () => {
  const b = await engines[engine].launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 800 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const read = (k) =>
      p.evaluate((k) => JSON.parse(localStorage.getItem("pocket2:" + k)), k);
    const play = async (selector) => {
      await p.locator(selector).first().click();
      await p.waitForSelector(
        ".sound-note[data-state=playing],.sound-note[data-state=done]",
      );
    };
    await p.goto(root + "scenarios/");
    await p.waitForSelector(".scene-card");
    assert.equal(await p.locator(".scene-card").count(), 10);
    for (const u of units) {
      for (const [i, r] of u.rounds.entries()) {
        const id = u.id + "-" + (i + 1);
        await p.goto(root + "scenarios/?id=" + u.id + "&round=" + (i + 1));
        await p.waitForSelector("#scene-options button");
        assert.equal(await p.locator("h1").innerText(), u.title);
        assert(!(await p.locator("main").innerText()).includes(r.de));
        assert.equal(
          await p.locator("[data-play=de]").first().getAttribute("aria-label"),
          null,
        );
        await p.locator("[data-play=de]").first().focus();
        await p.keyboard.press("Enter");
        await p.waitForSelector(
          ".sound-note[data-state=playing],.sound-note[data-state=done]",
        );
        if (i === 0) await play("[data-slow]");
        const wrong = (r.answer + 1) % 3;
        await p.click('[data-choice="' + wrong + '"]');
        assert(
          (await p.locator("#scene-feedback").innerText()).includes(
            r.feedback[wrong],
          ),
        );
        await play("[data-play=clue]");
        await p.click('[data-choice="' + r.answer + '"]');
        await p.waitForSelector("#produce");
        assert(
          (await p.locator("#scene-feedback").innerText()).includes(
            r.feedback[r.answer],
          ),
        );
        assert.equal((await read("recall:" + id)).items["0"].later, 0);
        if (r.order)
          for (const t of r.order)
            await p
              .locator("#pieces")
              .getByRole("button", { name: t, exact: true })
              .click();
        if (u.level !== "Pre-A1") await p.fill("#scene-draft", draft);
        else assert.equal(await p.locator("#scene-draft").count(), 0);
        await p.click("#compare");
        await p.waitForSelector("#model");
        assert((await p.locator("#model").innerText()).includes(r.model));
        await play("[data-play=model]");
        await play("[data-play=translation]");
        assert(await p.isDisabled("#finish"));
        for (const c of await p.locator("#model input").all()) await c.check();
        await p.click("#finish");
        await p.waitForSelector("#next a");
        assert.equal((await read("scene:" + id)).done, true);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        await p.reload();
        await p.waitForSelector("#next a");
        if (u.level !== "Pre-A1")
          assert.equal(await p.inputValue("#scene-draft"), draft);
      }
      console.log("Checked both situations", u.id);
    }
    const id = "rail-change-1";
    await p.evaluate(() => {
      const k = "pocket2:recall:rail-change-1",
        v = JSON.parse(localStorage[k]);
      v.items[0].due = Date.now() - 1000;
      localStorage[k] = JSON.stringify(v);
    });
    await p.goto(root + "scenarios/?review=1");
    await p.waitForSelector("#scene-options button");
    await p.click(
      '[data-choice="' +
        units.find((x) => x.id === "rail-change").rounds[0].answer +
        '"]',
    );
    assert.equal((await read("recall:" + id)).items["0"].later, 1);
    await p.goto(root + "resources/");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#export"),
    ]);
    const fresh = await b.newPage();
    await fresh.goto(root + "resources/");
    await fresh.setInputFiles("#restore", await file.path());
    await fresh.waitForFunction(() =>
      document.querySelector("#backupState").textContent.includes("added"),
    );
    await fresh.goto(root + "scenarios/?id=rail-change");
    await fresh.waitForSelector("#next a");
    assert.equal(await fresh.inputValue("#scene-draft"), draft);
    await fresh.route("**/scene-de-*.mp3", (r) => r.abort());
    await fresh.goto(root + "scenarios/?id=repair");
    await fresh.locator("[data-play=de]").first().click();
    await fresh.waitForFunction(() =>
      document.querySelector(".sound-note").textContent.includes("unavailable"),
    );
    await fresh.click("#transcript summary");
    assert(await fresh.isVisible("#transcript [lang=de]"));
    assert.deepEqual(errors, []);
    console.log(
      engine,
      "passed 20 listening tasks, retry, interruption, response models, persistence, delayed recall, backup and failed audio",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
