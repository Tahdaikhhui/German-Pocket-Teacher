// Run against a local build with Playwright available from the parent directory.
const { chromium, firefox, webkit } = require("playwright");
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const root =
  process.env.ACADEMY_URL || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const run = async () => {
  const engine = process.env.ENGINE || "chromium";
  const b = await { chromium, firefox, webkit }[engine].launch(
      engine === "chromium"
        ? {
            executablePath: process.env.CHROME_PATH,
            args: [
              "--no-sandbox",
              "--use-fake-device-for-media-stream",
              "--use-fake-ui-for-media-stream",
            ],
          }
        : {},
    ),
    fail = [];
  const context = await b.newContext({
    viewport: { width: 390, height: 850 },
    reducedMotion: "reduce",
  });
  const p = await context.newPage();
  p.setDefaultTimeout(6500);
  const errors = [];
  const trace = (page) => {
    page.on("console", m => {
      if (["error", "warning"].includes(m.type())) console.log(m.type(), m.text().slice(0,300));
    });
    page.on("requestfailed", r => {
      if (r.url().includes("/data/exams/")) console.log("Paper fetch", r.url(), r.failure());
    });
  };
  trace(p);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const goto = async (path) => {
    await p.goto(root + path);
    await p.waitForSelector(".mast");
    if (!path) await p.waitForSelector("#theme");
  };
  const click = (sel) => p.locator(sel).first().click(),
    is = (sel) => p.locator(sel).first().waitFor({ state: "visible" });
  const read = (key) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem("pocket2:" + k)), key);
  const test = async (name, fn) => {
    try {
      await fn();
      console.log("PASS", name);
    } catch (e) {
      fail.push(name);
      console.log("FAIL", name, e.message.slice(0, 400));
      console.log("Page", p.url(), (await p.locator("body").innerText()).slice(0, 450));
      await p.screenshot({ path: "failure-" + name + ".jpg" });
    }
  };
  const quiz = async (id) => {
    await is(id + " [data-q]");
    const rows = await p.locator(id + " [data-check-q]").count();
    assert(rows > 0);
    for (let i = 0; i < rows; i++) {
      await click(id + ' [data-q="' + i + '"]');
      await click(id + ' [data-check-q="' + i + '"]');
    }
  };
  const listen = async (selector) => {
    await p.evaluate(() => {
      window.states = [];
      document.addEventListener("studyplay", (e) =>
        window.states.push(e.detail.status),
      );
    });
    await click(selector);
    await p.waitForFunction(() => window.states.includes("playing"));
    await p.waitForFunction(() => window.states.includes("done"), null, {
      timeout: 15000,
    });
  };
  await test("home", async () => {
    await goto("");
    await is("#gpt-start");
    assert.equal(await p.locator(".station").count(), 7);
    assert.equal(await read("welcome-seen"), true);
    // Returning learners should be able to start the greeting themselves.
    await p.reload();
    await is("#gpt-start");
    await click(".greeting-toggle");
    await listen(".say-hi");
    await click("#theme");
    assert.equal(await read("dark"), true);
    await p.reload();
    await is("#theme");
    assert.equal(await p.getAttribute("html", "data-theme"), "dark");
    await p.keyboard.press("Control+k");
    await is("#atlasGlobalQuery");
    await p.fill("#atlasGlobalQuery", "Sounds & the alphabet");
    await p.waitForSelector('.atlas-result[href*="A1-01"]');
    await p.keyboard.press("Escape");
    await click("#settingsButton");
    await p.check("#reading");
    assert.equal(await read("reading"), true);
    await p.keyboard.press("Escape");
  });
  await test("homepage topics", async () => {
    await is("#gpt-start");
    const card = p.locator(".city");
    assert.equal(await card.count(), 1);
    await card.scrollIntoViewIfNeeded();
    // Firefox can reject decode() before a lazy image has an active request.
    // Wait for the real image, and still require decoding and a visible layout.
    await p.waitForFunction(() => document.querySelector(".city img")?.naturalWidth > 0);
    await card.locator("img").evaluate(img => img.decode());
    const initial = p.viewportSize();
    try {
      for (const width of [320, 390, 768, 1330]) {
        await p.setViewportSize({ width, height: 850 });
        const shape = await card.evaluate(section => {
          const box = section.getBoundingClientRect();
          const image = section.querySelector("img").getBoundingClientRect();
          const heading = section.querySelector("h2").getBoundingClientRect();
          const link = section.querySelector("a").getBoundingClientRect();
          return {
            height: box.height,
            fits: section.scrollWidth <= section.clientWidth + 1,
            aligned: image.width > 0 && image.right <= heading.left + 1 &&
              image.top <= heading.top && image.bottom >= link.bottom - 1,
          };
        });
        assert.ok(shape.fits && shape.aligned && shape.height < 240,
          JSON.stringify({ width, ...shape }));
      }
    } finally {
      await p.setViewportSize(initial);
    }
    await card.getByRole("link", { name: "Explore topics" }).click();
    await is("#domainCards a");
  });
  await test("welcome", () => require("./welcome-check.cjs")(b, root, engine));
  await test("advanced courses", () => require("./seminars-check.cjs")(b, root, engine));
  await test("foundation", async () => {
    await goto("pre-a1/?unit=start-01");
    await listen('[data-fz-voice="@letter/I"][data-fz-pace="slow"]');
    await quiz("#fzQuestions");
    await p.fill("#fzTypeInput", "Apfel");
    await p.press("#fzTypeInput", "Enter");
    await click("#fzComplete");
    assert.equal(await read("foundation:done:start-01"), true);
    await goto("");
    await is("#gpt-start");
    assert((await p.getAttribute("#gpt-start", "href")).endsWith("start-02"));
    await goto("pre-a1/?lab=alphabet");
    await is('[data-fz-voice="@letter/A"]');
    assert.equal(await p.locator('[data-fz-voice^="@letter/"]').count(), 60);
    await listen('[data-fz-voice="@letter/Ä"]');
    await listen('[data-fz-voice="@letter/Ü"]');
  });
  await test("numbers", async () => {
    await goto("pre-a1/?lab=numbers");
    await p.fill("#fzNumberInput", "42");
    await p.press("#fzNumberInput", "Enter");
    assert((await p.innerText("#fzNumberWord")).includes("zweiundvierzig"));
    await listen("#fzNumberPlay");
  });
  await test("lesson", async () => {
    await goto("lessons/B1-01/");
    await p.fill("#draft", "Straße, Grüße und Bücher.");
    await quiz("#checks");
    await click("#complete");
    assert.equal(await read("lesson:B1-01"), true);
    await p.reload();
    assert.equal(await p.inputValue("#draft"), "Straße, Grüße und Bücher.");
    await goto("");
    await is("#gpt-start");
    assert((await p.getAttribute("#gpt-start", "href")).includes("B1-02"));
    await goto("courses/B1/");
    await is(".course-layout");
    await click("#recent-btn");
    await is('#recent-pop a[href*="B1-01"]');
  });
  await test("word", async () => {
    await goto("library/?q=Hallo");
    await is("#entry-v1");
    await click("#entry-v1 [data-save]");
    await click("#entry-v1 [data-open-entry]");
    await p.fill("#entry-v1 textarea", "Meine Notiz");
    assert.equal(await read("note:v1"), "Meine Notiz");
    await listen("#entry-v1 [data-word-lang=de]");
    await listen("#entry-v1 [data-word-lang=en]");
    await goto("practice/?card=v1");
    await click("#reveal");
    await click("#got");
    assert((await read("review:v1")).due > 0);
  });
  await test("grammar", async () => {
    await goto("grammar/?level=A1");
    await click(".syntax summary");
    await is("table");
    await click("#grammarItems summary");
    await click("[data-gram-question] [data-q]");
    await click("[data-gram-question] [data-check-q]");
    await is(".feedback");
  });
  await test("reading", async () => {
    await goto("reading/?level=A1");
    await click("summary.v10-title, .v10-study>summary");
    await click(".v10-copy a");
    await is("#lensBody h2");
    await p.keyboard.press("Escape");
    const a = p.locator(".v10-study").first();
    for (const x of await a.locator("[data-quiz]").all()) {
      await x.locator("[data-answer]").first().click();
      await x.locator("[data-submit-answer]").click();
    }
    await a.locator("[data-complete]").click();
    assert(await read("lesson:v10:r10-a1-01"));
  });
  await test("listening", async () => {
    await goto("listening/?level=A1");
    await click(".v10-study>summary");
    // Stop once before decoding can finish, then separately test the
    // expanded controls. The Stop button moves when the seek bar appears.
    const earlyStop = await p.evaluate(() => {
      const player = document.querySelector(".player");
      document.querySelector("[data-play]").click();
      const loading = player.dataset.phase;
      player.querySelector(".v20-voice-stop").click();
      return [loading, player.dataset.phase, player.hidden];
    });
    assert.deepEqual(earlyStop, ["loading", "stopped", true]);
    assert.equal(await p.locator("[data-playing]").count(), 0);
    await click("[data-play]");
    await is('[data-play][data-playing="playing"]');
    assert(await p.isHidden(".player"));
    await click("[data-slow]");
    await is('[data-slow][data-playing="playing"]');
    assert(await p.isHidden(".player"));
    await click("#settingsButton");
    await is(".player .sound-time");
    assert.equal(await p.locator("[data-playing]").count(), 1);
    await click(".v20-voice-stop");
    assert.equal(await p.locator("[data-playing]").count(), 0);
  });
  await test("writing", async () => {
    await goto("writing/?level=A2");
    await click(".v10-study>summary");
    await p.locator(".v10-study textarea").first().fill("Guten Tag!");
    await p.reload();
    await click(".v10-study>summary");
    assert.equal(
      await p.locator(".v10-study textarea").first().inputValue(),
      "Guten Tag!",
    );
  });
  await test("speaking", async () => {
    await goto("speaking/?level=B2");
    await click(".v10-study>summary");
    await is(".rec-start");
    if (engine === "chromium" && !process.env.ACADEMY_URL) {
      await click(".rec-start");
      await is(".rec-stop:enabled");
      await p.waitForTimeout(500);
      await click(".rec-stop:enabled");
      await is(".rec-playback");
      await is(".rec-download");
    }
  });
  await test("bad-audio", async () => {
    // Papers 48 and 49 share a recording. Isolate the simulated failure from
    // the healthy exam in the main learner profile, including the HTTP cache.
    const broken = await b.newPage({ viewport: { width: 390, height: 850 } });
    trace(broken);
    broken.setDefaultTimeout(12000);
    let intercepted = 0;
    try {
      await broken.goto(root + "certification/mock/?level=A1&test=49");
      await broken.waitForSelector("#cpBegin");
      await broken.route("**/*.mp3", (r) => {
        intercepted++;
        return r.fulfill({
          contentType: "audio/mpeg",
          headers: { "cache-control": "no-store" },
          body: "broken",
        });
      });
      await broken.click("#cpBegin");
      await broken.waitForFunction(() =>
        document.querySelector("#cpAudioReadiness")?.innerText.includes("not load"),
      );
      assert(intercepted > 0, "corrupt recording was never requested");
      assert.equal(await broken.evaluate(() =>
        localStorage.getItem("pocket2:certification:a1-49:v19")), null);
      assert.equal(await broken.locator("#cpClock").count(), 0);
    } finally {
      await broken.close();
    }
  });
  await test("mock", async () => {
    await goto("certification/mock/?level=A1&test=48");
    await click("#cpBegin");
    await p.waitForFunction(() =>
      document.querySelector("#cpClock") ||
      document.querySelector("#cpAudioReadiness")?.textContent.includes("timer has not started"),
      null, { timeout: 12000 }
    );
    const failure = await p.locator("#cpAudioReadiness").allTextContents();
    assert.equal(await p.locator("#cpClock").count(), 1, failure.join(" "));
    await is("#cpClock");
    const id = "certification:a1-48:v19",
      a = await read(id);
    assert.equal(a.deadline - a.startedAt, 4800000);
    await click("input[data-answer]");
    await click(".genesis-qflag input");
    await click('[data-step="1"]');
    await click("[data-device-track]");
    await p.waitForSelector(".player[data-phase=playing]",{state:"attached"});
    assert(await p.isHidden(".player"));
    await click("[data-stop-track]");
    await click('[data-step="2"]');
    await p.fill("#draft-0", "Liebe Anna,");
    await p.reload();
    await is("#draft-0");
    assert.equal(await p.inputValue("#draft-0"), "Liebe Anna,");
    const s = await read(id);
    assert.equal(s.deadline, a.deadline);
    assert.equal(s.flags.length, 1);
    assert.equal(Object.keys(s.answers).length, 1);
    assert.equal(s.activeSection, 2);
    await click(".genesis-qgrid button");
    await is("#cpReading");
    await click(".cp-toolbar a");
    await click("#cpSubmit");
    await is("#cpRetry");
    assert.equal((await read(id)).status, "submitted");
    await p.fill("#cpWritingScore", "14");
    await p.fill("#cpSpeakingScore", "20");
    await click("#cpSaveScore");
    assert.equal((await read(id)).selfScores.speaking, 20);
    await goto("insights/");
    await is(".overview");
    assert((await p.innerText(".overview")).includes("Paper 48"));
  });
  await test("expiry", async () => {
    await goto("certification/mock/?level=A2&test=46&mode=practice");
    await click("#cpBegin");
    await is("#cpEnableClock");
    await click("#cpEnableClock");
    const id = "certification:a2-46:practice:v19",
      s = await read(id);
    assert.equal(s.deadline - s.practiceClockStartedAt, 6300000);
    await p.evaluate((end) => {
      Date.now = () => end + 1;
      document.dispatchEvent(new Event("visibilitychange"));
    }, s.deadline);
    await is("#cpRetry");
    assert.equal((await read(id)).status, "expired");
    assert((await p.innerText("h1")).includes("Time expired"));
  });
  await test("backup", async () => {
    await goto("resources/");
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("#export"),
    ]);
    const path = await download.path();
    const d = JSON.parse(fs.readFileSync(path));
    assert.equal(d.storage["pocket2:lesson:B1-01"], true);
    assert(d.storage["pocket2:certification:a1-48:v19"]);
    await p.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("pocket2:note:v1", '"newer"');
    });
    await p.setInputFiles("#restore", path);
    await p.waitForFunction(() =>
      document.querySelector("#backupState").textContent.includes("added"),
    );
    assert.equal(await read("lesson:B1-01"), true);
    assert.equal(await read("note:v1"), "newer");
    assert.equal((await read("certification:a1-48:v19")).status, "submitted");
    await p.setInputFiles("#restore", {
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from("bad"),
    });
    await p.waitForFunction(() =>
      document.querySelector("#backupState").textContent.includes("Could not"),
    );
    assert.equal(await read("note:v1"), "newer");
  });
  await test("legacy", async () => {
    await p.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("gpt-a1-done", '["A1-01"]');
      localStorage.setItem("gpt-bookmarks", '["v1"]');
    });
    await goto("");
    await is("#gpt-start");
    assert((await p.getAttribute("#gpt-start", "href")).includes("A1-02"));
    await goto("library/");
    await is("#cards article");
    assert.equal(await read("save:v1"), true);
  });
  await b.close();
  console.log({ fail, errors });
  if (fail.length || errors.length) process.exitCode = 1;
};
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
