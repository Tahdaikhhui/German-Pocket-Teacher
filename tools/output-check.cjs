// Verify offline decoding separately from device playback and timer readiness.
const { firefox, chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const engine = process.env.ENGINE || "firefox";
  const b = await { firefox, chromium, webkit }[engine].launch(
    engine === "chromium"
      ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] }
      : {},
  );
  const p = await b.newPage({ viewport: { width: 390, height: 830 } });
  p.setDefaultTimeout(15000);
  const root = "http://127.0.0.1:8321/German-Pocket-Teacher/";
  const click = async (s) => p.locator(s).first().click();
  await p.goto(root + "pre-a1/?lab=alphabet");
  await p.waitForSelector("[data-fz-voice]");
  const summary = await p.evaluate(async () => {
    const base = "/German-Pocket-Teacher/";
    const { extract } = await import(base + "js/speech-dsp.js");
    const { resolveAudio } = await import(base + "js/study-audio.js");
    const load = new OfflineAudioContext(1, 44100, 44100),
      cache = new Map();
    const rendered = [];
    for (const [key, lang] of [
      ["Guten Morgen", "de"],
      ["@letter/I", "de"],
      ["@letter/Ä", "de"],
      ["@letter/Ü", "de"],
      ["zweiundvierzig", "de"],
      ["Hallo", "de"],
      ["Hello", "en"],
    ]) {
      const [file, at, dur, slow] = resolveAudio(key, lang, true)[0];
      if (!cache.has(file))
        cache.set(
          file,
          await load.decodeAudioData(
            await (
              await fetch(base + "assets/study-audio/" + file)
            ).arrayBuffer(),
          ),
        );
      const a = extract(cache.get(file), at, dur, slow);
      const ctx = new OfflineAudioContext(1, a.length, 44100),
        src = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, a.length, 44100);
      buf.copyToChannel(a, 0);
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
      const samples = (await ctx.startRendering()).getChannelData(0);
      rendered.push([
        key,
        samples.length,
        samples.some((x) => Math.abs(x) > 0.075),
      ]);
    }
    return rendered;
  });
  console.log("Offline rendering", summary);
  await p.evaluate(() => {
    window.events = [];
    document.addEventListener("studyplay", (e) =>
      window.events.push(e.detail.status),
    );
  });
  await click('[data-fz-voice="@letter/Ü"]');
  await p.waitForFunction(
    () => events.includes("done") || events.includes("error"),
  );
  console.log(
    "Playback",
    await p.evaluate(() => window.events),
    await p.locator("#status").textContent(),
  );
  await p.goto(root + "certification/mock/?level=A1&test=46");
  await click("#cpSample");
  await p.waitForSelector(".player[data-phase=playing]",{state:"attached"});
  assert(await p.isHidden(".player"));
  await click("#cpBegin");
  await p.waitForFunction(
    () =>
      document.querySelector("#cpClock") ||
      document
        .querySelector("#cpAudioReadiness")
        ?.textContent.includes("timer has not started"),
  );
  if (await p.locator("#cpClock").count())
    console.log("Timed exam started", await p.innerText("#cpClock"));
  else {
    const text = await p.innerText("#cpAudioReadiness");
    console.log("Blocked attempt", text);
    assert(text.includes("timer has not started"));
    assert.equal(
      await p.evaluate(() =>
        localStorage.getItem("pocket2:certification:a1-46:v19"),
      ),
      null,
    );
  }
  await p.goto(root + "certification/mock/?level=A1&test=46&mode=practice");
  await click("#cpBegin");
  await p.waitForSelector("#cpEnableClock");
  console.log("Transcript mode ready");
  await b.close();
  assert(summary.every((r) => r[2]));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
