// Compare the same instant around the world, including fractional UTC offsets.
const assert = require("node:assert/strict");
const instant = new Date("2026-07-06T09:00:00Z");
const examples = [
  ["America/Los_Angeles", "night", "Hallo, Nachteule!", "Hello, night owl!"],
  ["America/New_York", "morning", "Guten Morgen!", "Good morning!"],
  ["Europe/Berlin", "day", "Guten Tag!", "Good day!"],
  [
    "Asia/Kathmandu",
    "afternoon",
    "Einen schönen Nachmittag!",
    "Good afternoon!",
  ],
  ["Asia/Tokyo", "evening", "Guten Abend!", "Good evening!"],
];

const scenes = {
  morning: "sunrise",
  day: "midday",
  afternoon: "kite",
  evening: "sunset",
  night: "stars",
};

async function checkSky(card, period) {
  const sky = card.locator(".sky svg");
  assert.equal(await card.getAttribute("data-period"), period);
  assert.equal(await sky.getAttribute("data-scene"), scenes[period]);
  assert.equal(await sky.getAttribute("aria-hidden"), "true");
  assert(await sky.isVisible());
  assert(await sky.evaluate((svg) => {
    // Reduced motion must preserve the fixed positions of rays, trees and stars.
    const geometry = [...svg.querySelectorAll("[style*=transform]")];
    return geometry.length > 0 && geometry.every((node) =>
      getComputedStyle(node).transform !== "none"
    );
  }), period + " missing scene geometry");
}

async function checkRollover(browser, root) {
  const p = await browser.newPage({
    timezoneId: "Asia/Dhaka",
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  try {
    const local = time => new Date("2026-12-16T" + time + "+06:00");
    await p.clock.install({ time: local("17:59:00") });
    await p.clock.pauseAt(local("17:59:59"));
    await p.addInitScript(() => localStorage.setItem("pocket2:welcome-seen", "true"));
    await p.goto(root);
    const card = p.locator(".say-hi");
    await p.locator(".greeting-toggle").press("Enter");
    await checkSky(card, "afternoon");
    await p.context().setOffline(true);
    await p.clock.fastForward(1000);
    await checkSky(card, "evening");
    assert.equal(await card.locator("b").innerText(), "Guten Abend!");
    await p.clock.fastForward(4 * 60 * 60 * 1000);
    await checkSky(card, "night");
    assert.equal(await card.locator("b").innerText(), "Hallo, Nachteule!");
    assert.equal(await card.getAttribute("title"), "Listen in German");
  } finally {
    await p.close();
  }
}

// Catch even a brief player flash while the greeting loads or finishes.
function watchPlayer() {
  window.playerShown = false;
  document.addEventListener("studyplay", () => {
    queueMicrotask(() => {
      if (document.querySelector(".player:not([hidden])"))
        window.playerShown = true;
    });
  });
}
async function checkWelcome(browser, root, engine) {
  const errors = [];
  for (const [timezoneId, slot, de, en] of examples) {
    const p = await browser.newPage({
      timezoneId,
      viewport: { width: 320, height: 740 },
    });
    try {
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.clock.setFixedTime(instant);
      await p.addInitScript(watchPlayer);
      // Simulate a browser where autoplay is denied until the learner presses play.
      await p.addInitScript(() => {
        const Real = window.AudioContext || window.webkitAudioContext;
        window.AudioContext = class extends Real {
          get state() {
            return window.allowSound ? super.state : "suspended";
          }
          resume() {
            return window.allowSound
              ? super.resume()
              : Promise.reject(new DOMException("Blocked", "NotAllowedError"));
          }
        };
        window.states = [];
        document.addEventListener("studyplay", (e) =>
          states.push(e.detail.status),
        );
      });
      const requests = [];
      p.on("request", (r) => {
        if (r.url().includes("/welcome-") && r.url().endsWith(".mp3"))
          requests.push(r.url());
      });
      // Delay the module in one case so an interaction can precede the card.
      if (slot === "morning") {
        let release;
        const ready = new Promise((resolve) => {
          release = resolve;
        });
        const url = "**/js/home-v20.js*";
        await p.route(url, async (route) => {
          await ready;
          await route.continue();
        });
        try {
          await p.goto(root, { waitUntil: "commit" });
          await p.waitForSelector("[data-course-picker]");
          await p.keyboard.press("Tab");
        } finally {
          release();
        }
      } else await p.goto(root);
      const card = p.locator(".say-hi");
      const toggle = p.locator(".greeting-toggle");
      await toggle.waitFor();
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.ok(await card.isHidden());
      assert.equal(await toggle.innerText(), de);
      const target = await toggle.boundingBox();
      assert.ok(target.height >= 44 && target.height < 80);
      await toggle.locator(".greeting-orb").click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      await checkSky(card, slot);
      assert.equal(await card.locator("b").innerText(), de);
      assert.ok((await card.locator("small").innerText()).startsWith(en));
      assert.ok((await card.locator("span[lang=de]").innerText()).length > 8);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await p.waitForFunction(
        () => states.filter((x) => x === "stopped").length >= 2,
      );
      assert.ok(await p.locator(".player").isHidden());
      assert.ok(await p.locator("#status").isHidden());
      assert.ok(
        await p.evaluate(
          () => !states.includes("playing") && !states.includes("error"),
        ),
      );
      await p.evaluate(() => {
        window.allowSound = true;
      });
      const padding = () =>
        p.evaluate(() => getComputedStyle(document.body).paddingBottom);
      const before = await padding();
      await card.focus();
      await p.keyboard.press("Enter");
      await p.waitForSelector('.player[data-phase="playing"]', {
        state: "attached",
      });
      assert.ok(await p.locator(".player").isHidden());
      assert.equal(await padding(), before);
      assert.equal(await card.getAttribute("title"), "Stop greeting");
      assert.ok(
        requests.length &&
          requests.every((url) => url.endsWith("/welcome-" + slot + ".mp3")),
      );
      if (slot === "morning") await p.keyboard.press("Escape");
      else await card.click();
      await p.waitForSelector(".say-hi:not([data-active])", {state: "attached"});
      if (slot !== "morning") await toggle.click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.ok(await card.isHidden());
      assert.equal(await p.evaluate(() => window.playerShown), false);
      assert.equal(await card.getAttribute("title"), "Listen in German");
      requests.length = 0;
      await p.reload();
      await p.waitForSelector("#gpt-start");
      await toggle.waitFor();
      assert.equal(await p.locator(".say-hi").count(), 1);
      assert.ok(await card.isHidden());
      assert.deepEqual(requests, []);
      if (slot === "morning") {
        await toggle.press("Space");
        // Change the device clock while the page stays open. The greeting must
        // update with no fresh audio attempt or navigation.
        for (const [hour, greeting] of [
          [4, 0],
          [5, 1],
          [10, 1],
          [11, 2],
          [13, 2],
          [14, 3],
          [17, 3],
          [18, 4],
          [21, 4],
          [22, 0],
        ]) {
          await p.clock.setFixedTime(
            new Date(instant.valueOf() + (hour - 5) * 3600000),
          );
          await p.evaluate(() => window.dispatchEvent(new Event("focus")));
          assert.equal(
            await card.locator("b").innerText(),
            examples[greeting][2],
          );
          await checkSky(card, examples[greeting][1]);
        }
        assert.deepEqual(requests, []);
      }
    } finally {
      await p.close();
    }
  }
  await checkRollover(browser, root);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    engine,
    "five local greetings and scenes, clock changes, offline sunset and night, reduced motion, blocked autoplay, inline playback without a timeline, stop and silent return",
  );
}

module.exports = checkWelcome;
if (require.main === module)
  (async () => {
    const engine = process.env.ENGINE || "chromium";
    const b = await require("playwright")[engine].launch(
      engine === "chromium"
        ? {
            executablePath: process.env.CHROME_PATH,
            args: ["--autoplay-policy=no-user-gesture-required"],
          }
        : {},
    );
    try {
      const root =
        process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
      await checkWelcome(b, root, engine);
      if (engine === "chromium") {
        const page = await b.newPage({ timezoneId: "Asia/Tokyo" });
        await page.clock.setFixedTime(instant);
        await page.addInitScript(watchPlayer);
        await page.goto(root);
        await page.waitForSelector('.player[data-phase="playing"]', {
          state: "attached",
        });
        assert.ok(await page.locator(".player").isHidden());
        await page.waitForFunction(
          () => document.querySelector(".player").dataset.phase === "done",
        );
        assert.equal(
          await page.locator(".say-hi").getAttribute("title"),
          "Listen in German",
        );
        assert.equal(await page.evaluate(() => window.playerShown), false);
        await page.reload();
        await page.waitForSelector("#gpt-start");
        assert.ok(await page.locator(".player").isHidden());
        console.log(
          "PASS audible autoplay permitted, finished and idle on reload",
        );
      }
    } finally {
      await b.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
