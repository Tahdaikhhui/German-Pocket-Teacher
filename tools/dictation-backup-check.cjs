// Exercise backup and restore in a disposable context with synthetic progress.
const { chromium, firefox, webkit } = require("playwright");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const { prompts } = require("../data/dictation-v13.json");
const engine = process.env.ENGINE || "chromium";
const root = "http://127.0.0.1:8321/German-Pocket-Teacher/";
const prefix = "pocket2:atlas:dictation:";
const route = root + "dictation/?level=A1&domain=a1-introductions";
(async () => {
  const browser = await { chromium, firefox, webkit }[engine].launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const read = (key) =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
    const submit = async (storage) => {
      await p.setInputFiles("#restore", {
        name: "test-progress.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({ app: "german-pocket-teacher", schema: 3, storage }),
        ),
      });
      await p.waitForFunction(() =>
        document.querySelector("#backupState").textContent.includes("added"),
      );
    };
    await p.goto(route);
    const draft = "Hallo, ich heiße Emir.";
    await p.fill("#dictationInput", draft);
    await p.click("#dictationCheck");
    const firstKey = prefix + "a1-introductions";
    const first = await read(firstKey);
    assert.equal(first[0].draft, draft);
    assert(first[0].exact);
    const records = {};
    for (const { id, domainId, de } of prompts) {
      const row =
        id === first[0].id
          ? first[0]
          : { id, draft: de, exact: true, coverage: 100, time: 1 };
      (records[prefix + domainId] ??= []).push(row);
    }
    await p.evaluate((rows) => {
      for (const [key, value] of Object.entries(rows))
        localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem("pocket2:note:v1", JSON.stringify("older"));
    }, records);
    // Hold the external links catalogue until the backup controls are ready.
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const list = root + "data/free-resources.json";
    await p.route(list, async (route) => {
      await gate;
      await route.continue();
    });
    await p.goto(root + "resources/", { waitUntil: "domcontentloaded" });
    await p.waitForSelector("#export");
    await p.evaluate(() => document.fonts.ready.then(() => true));
    const top = () =>
      p
        .locator("#export")
        .evaluate((el) => el.getBoundingClientRect().top + scrollY);
    const before = await top();
    release();
    await p.waitForSelector("#resourceSearch");
    assert(
      Math.abs((await top()) - before) < 30,
      "The catalogue moved the backup button",
    );
    await p.unroute(list);
    const [file] = await Promise.all([
      p.waitForEvent("download", { timeout: 20000 }),
      p.click("#export"),
    ]);
    const backup = JSON.parse(readFileSync(await file.path(), "utf8"));
    for (const [key, value] of Object.entries(records))
      assert.deepEqual(backup.storage[key], value);
    await p.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("pocket2:note:v1", JSON.stringify("newer"));
    });
    await p.setInputFiles("#restore", await file.path());
    await p.waitForFunction(() =>
      document.querySelector("#backupState").textContent.includes("added"),
    );
    assert.equal(await read("pocket2:note:v1"), "newer");
    for (const [key, value] of Object.entries(records))
      assert.deepEqual(await read(key), value, key);
    await p.goto(route);
    await p.waitForSelector("#dictationInput");
    assert.equal(await p.inputValue("#dictationInput"), draft);
    await p.goto(root + "resources/");
    await p.evaluate((k) => localStorage.removeItem(k), firstKey);
    await submit({
      [firstKey]: [{ ...first[0], coverage: 101 }],
      [prefix + "wrong-domain"]: first,
      [prefix + "invalid"]: [null],
      [prefix + "bad-draft"]: "not a list",
      "pocket2:lesson:A1-02": true,
    });
    for (const domain of [
      "a1-introductions",
      "wrong-domain",
      "invalid",
      "bad-draft",
    ])
      assert.equal(await read(prefix + domain), null);
    assert.equal(await read("pocket2:lesson:A1-02"), true);
    await p.route(list, (route) =>
      route.fulfill({ status: 503, body: "unavailable" }),
    );
    await p.reload();
    await p.waitForSelector("#retryGuides");
    const [offlineFile] = await Promise.all([
      p.waitForEvent("download", { timeout: 20000 }),
      p.click("#export"),
    ]);
    const offline = JSON.parse(readFileSync(await offlineFile.path(), "utf8"));
    assert.equal(offline.storage["pocket2:note:v1"], "newer");
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      prompts.length,
      "attempts in",
      Object.keys(records).length,
      "domains, draft reload, existing notes and invalid record handling",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
