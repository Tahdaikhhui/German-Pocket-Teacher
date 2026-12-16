// Test blocked and working audio output with disposable browser storage.
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const { sets } = require("../data/advanced-certification-v16_4.json");
const engine = process.env.ENGINE || "chromium";
const base = "http://127.0.0.1:8321/German-Pocket-Teacher/certification/";
(async () => {
  const browser = await { chromium, firefox, webkit }[engine].launch();
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 850 } });
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.setDefaultTimeout(12000);
    const read = key => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    for (const {level, number, practiceDurations} of sets) {
      const url = base + "advanced/session/?level=" + level + "&set=" + number + "&module=listening";
      const key = "pocket2:certification:advanced:" + level + ":" + number + ":listening";
      await p.goto(url);
      await p.waitForSelector("#advStart");
      if (number === 1) {
        await p.evaluate(() => {
          const Context = window.AudioContext || window.webkitAudioContext;
          window.AudioContext = class extends Context { get currentTime() { return 0; } };
        });
        await p.click("#advStart");
        await p.waitForFunction(() => document.querySelector("#advClock") ||
          document.querySelector("#advPreflight")?.textContent.includes("timer has not started"));
        assert.equal(await read(key), null, level + " started without output");
        assert(await p.isEnabled("#advStart"));
        await p.click("#advancedApp details summary");
        assert(await p.locator("details .adv-transcript").isVisible());
        await p.reload();
      }
      await p.click("#advStart");
      await p.waitForSelector("#advClock");
      const initial = await read(key);
      assert.equal(initial.deadline - initial.startedAt, practiceDurations.listening * 60000);
      await p.locator("input[data-q]").first().check();
      // Fail only the additional take. The original normal buffer must
      // still support a pitch-preserving slow replay without any network.
      if (number===4) await p.route('**/*-slow.mp3',route=>route.abort());
      await p.reload();
      await p.waitForSelector("#advClock");
      assert.equal((await read(key)).deadline, initial.deadline);
      assert(await p.locator("input[data-q]").first().isChecked());
      assert.equal(await p.locator("#advTranscript,.adv-transcript,.cp-key").count(), 0);
      await p.waitForFunction(() => !document.querySelector("#advTTS").disabled);
      if (number===4) await p.unroute('**/*-slow.mp3');
      await p.context().setOffline(true);
      try {
        for (const speed of ["#advTTS", "#advSlow"]) {
          await p.click(speed);
          await p.waitForFunction(() => document.querySelector("#advVoiceStatus").textContent.includes("Playing"));
          await p.click("#advAudioStop");
        }
      } finally { await p.context().setOffline(false); }
      p.once("dialog", d => d.accept());
      await p.click("#advSubmit");
      await p.waitForSelector(".adv-transcript");
      assert.equal((await read(key)).status, "submitted");
      assert.equal((await read(key)).transcriptOpened, false);
      assert.equal(await p.locator("q[lang=de]").count(),3);
      await p.context().setOffline(true);
      await p.click('[data-replay="slow"]');
      await p.waitForFunction(()=>document.querySelector('#reviewAudio [role=status]').textContent.includes('Playing'));
      await p.click('[data-replay="stop"]');
      await p.context().setOffline(false);
      console.log("PASS", level, number, "listening preflight, clock, saved answer and transcript");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
