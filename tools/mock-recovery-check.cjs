// Force a transient read failure, then a prolonged outage during a timed mock.
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const engine = process.env.ENGINE || "chromium";
const base = "http://127.0.0.1:8321/German-Pocket-Teacher/";
const mock = base + "certification/mock/?level=A1&test=48";
const data = base + "data/exams/a1-48.json";
const key = "pocket2:certification:a1-48:v19";
(async () => {
  const browser = await {chromium, firefox, webkit}[engine].launch();
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(12000);
    p.on("console", msg => {
      if (["warning","error"].includes(msg.type())) console.log(msg.text());
    });
    const read = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    let requests = 0;
    const unavailable = r => r.fulfill({status:503, headers:{"cache-control":"no-store"}, body:"unavailable"});
    await p.route(data, r => ++requests === 1 ? unavailable(r) : r.continue());
    await p.goto(mock);
    await p.waitForSelector("#cpBegin");
    assert.equal(requests, 2);
    assert.equal(await read(), null);
    await p.click("#cpBegin");
    await p.waitForSelector("#cpClock");
    await p.locator("input[data-answer]").first().check();
    const saved = await read();
    assert.equal(Object.keys(saved.answers).length, 1);
    await p.unroute(data);
    requests = 0;
    await p.route(data, r => { requests++; return unavailable(r); });
    await p.reload();
    await p.waitForSelector("#retryPaper");
    assert.equal(requests, 2);
    assert.deepEqual(await read(), saved);
    await p.unroute(data);
    await p.click("#retryPaper");
    await p.waitForSelector("#cpClock");
    assert.equal((await read()).deadline, saved.deadline);
    assert.deepEqual((await read()).answers, saved.answers);
    assert(await p.locator("input[data-answer]").first().isChecked());
    console.log("PASS",engine,"paper recovery with original deadline and answer");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode=1; });
