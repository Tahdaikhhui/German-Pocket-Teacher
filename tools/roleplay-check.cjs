// Run against a local static server with a fresh Playwright profile.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const engine = process.env.ENGINE || "chromium";
const root = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const units = require("../data/scenarios.json");
const book = require("../data/roleplay-v1.json");
const errors = [];
const page = async browser => {
  const ctx = await browser.newContext({
    viewport: {width: 360, height: 780}, hasTouch: true, reducedMotion: "reduce",
  });
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(e.message));
  p.setDefaultTimeout(14500);
  return p;
};
const key = id => "pocket2:skills-v15:roleplay:" + id;
const read = (p,id) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key(id));
const open = (p,id) => p.goto(root+"scenarios/?talk="+id);
const compact = async p =>
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),p.url());
const route = n => '[data-route="'+n+'"]';
const part = n => '[data-part="'+n+'"]';
async function build(p, path) {
  for (const i of path.parts.keys()) await p.click(part(i));
  await p.click("#rp-check");
  await p.waitForSelector("#rp-draft");
}
async function all(browser) {
  const p = await page(browser);
  await p.goto(root);
  await p.tap(".greeting-orb");
  assert.ok(await p.isVisible("#greeting-card"));
  await p.tap(".greeting-orb");
  assert.ok(await p.isHidden("#greeting-card"));
  await p.click('a[href*="mode=talk"]');
  await p.waitForSelector(".scene-card");
  assert.equal(await p.locator(".scene-card").count(),10);
  await p.click('a[href*="mode=talk"][href*="level=A1"]');
  await p.waitForSelector(".scene-card");
  assert.equal(await p.locator(".scene-card").count(),2);
  await p.click(".scene-modes a:first-child");
  await p.waitForSelector(".scene-card");
  assert.equal(await p.locator(".scene-card").count(),2);
  assert.deepEqual(Object.keys(book).sort(), units.map(x => x.id).sort());
  for (const u of units) {
    await p.setViewportSize({width: u.level==="B2" ? 320 : 375,height:806});
    await open(p,u.id);
    const b = book[u.id], paths = b.paths;
    await p.waitForSelector("[data-route]");
    if (u.id==="flats") await p.click("#theme");
    assert.equal(await p.innerText("h1"), u.title);
    assert.equal(paths.length,2);
    assert.equal(await p.innerText(".rp-line p"),u.rounds[0].de);
    assert.notEqual(paths[0].reply,paths[1].reply);
    assert.notEqual(paths[0].ask,paths[1].ask);
    await compact(p);
    for (const speed of ["normal","slow"]) {
      await p.locator('[data-speed="'+speed+'"]').press("Enter");
      await p.waitForSelector('#rp-audio-state[data-state="playing"],#rp-audio-state[data-state="done"]');
    }
    await p.click(route(2));
    assert.ok((await p.innerText("#rp-feedback")).includes(b.trap.why));
    assert.equal(await read(p,u.id),null);
    for (const [i,path] of paths.entries()) {
      assert.equal(await p.isVisible("#rp-english"),i===0);
      await p.click("#rp-hints");
      assert.equal(await p.isVisible("#rp-english"),i!==0);
      await p.click(route(i));
      assert.ok((await p.innerText("#rp-turn")).includes(path.reply));
      assert.equal(await p.locator("[data-part]").count(),path.parts.length);
      await compact(p);
      if (i===0) {
        await p.click(part(1));
        await p.click("#rp-check");
        assert.match(await p.innerText("#rp-feedback"),/each piece/);
        await p.reload();
        await p.waitForSelector(".rp-output");
        assert.equal(await p.innerText(".rp-output"),path.parts[1]);
        for (const n of path.parts.keys()) if (n!==1) await p.click(part(n));
        await p.click("#rp-check");
        assert.ok((await p.innerText("#rp-feedback")).includes(path.tip));
        for (const n of path.parts.keys()) await p.click("#rp-undo");
      }
      await build(p,path);
      await compact(p);
      assert.ok((await p.innerText("#rp-turn")).includes(path.ask));
      await p.click("#rp-compare");
      assert.match(await p.innerText("#rp-feedback"),/Write a reply/);
      const draft = "Hallo! <Text> & Grüße. ÄÖÜ";
      await p.fill("#rp-draft",draft);
      await p.reload();
      await p.waitForSelector("#rp-draft");
      assert.equal(await p.inputValue("#rp-draft"), draft);
      await p.click("#rp-compare");
      assert.equal(await p.innerText(".rp-mine p"), draft);
      assert.ok(await p.locator(".rp-cues li").count());
      assert.equal((await read(p,u.id)).paths[i].last,"");
      await p.click("#rp-edit");
      await p.fill("#rp-draft",path.model);
      await p.click("#rp-compare");
      assert.equal(await p.locator(".rp-cues li").count(),0,u.id+" "+i+" model missing a cue");
      await compact(p);
      await p.click("#rp-finish");
      assert.ok((await p.innerText("#rp-turn")).includes(path.end));
      assert.equal((await read(p,u.id)).paths[i].last,path.model);
      await p.click("#rp-back");
    }
    await p.reload();
    await p.waitForSelector("[data-route]");
    assert.equal(await p.locator(".rp-choices em").count(),2);
    assert.ok(await p.isHidden("#rp-english"));
    await p.click(route(0));
    await p.click("#rp-again");
    assert.equal((await read(p,u.id)).paths[0].last,paths[0].model);
    assert.equal((await read(p,u.id)).paths[1].last,paths[1].model);
    console.log("PASS",u.id,"both paths, normal and slow opening, order, drafts and review");
  }
  await p.context().close();
}

async function recovery(browser) {
  const p = await page(browser);
  await p.route("**/data/roleplay-v1.json", r => r.abort());
  await open(p,"breakfast");
  await p.waitForSelector("#app .paper button");
  assert.match(await p.innerText("h1"),/could not load/);
  await p.unroute("**/data/roleplay-v1.json");
  await p.route("**/*.mp3*", r => r.abort());
  await p.click("#app .paper button");
  await p.click("[data-speed=normal]");
  await p.waitForSelector('#rp-audio-state[data-state="error"]');
  await p.context().setOffline(true);
  await p.click(route(1));
  await build(p,book.breakfast.paths[1]);
  await p.fill("#rp-draft","Nein, danke!");
  await p.context().setOffline(false);
  await p.goto(root+"planner/");
  await p.waitForSelector("[data-start]");
  await p.selectOption("#v20Level","A1");
  await p.click("#v20PlanForm button");
  await p.waitForSelector('#v20Today a[href*="talk=breakfast"]');
  await p.goto(root+"resources/");
  const [file] = await Promise.all([p.waitForEvent("download"),p.click("#export")]);
  const buffer = fs.readFileSync(await file.path());
  assert.equal(JSON.parse(buffer).storage[key("breakfast")].paths[1].draft,"Nein, danke!");
  const q = await page(browser);
  await q.goto(root+"resources/");
  await q.setInputFiles("#restore",{name:"test.json",mimeType:"application/json",buffer});
  await q.waitForFunction(()=>document.querySelector("#backupState").textContent.includes("records added"));
  await open(q,"breakfast");
  await q.waitForSelector("#rp-draft");
  assert.equal(await q.inputValue("#rp-draft"),"Nein, danke!");
  const other = await q.context().newPage();
  await open(other,"breakfast");
  await other.waitForSelector("#rp-draft");
  await q.fill("#rp-draft","Das war alles.");
  await other.fill("#rp-draft","Danke.");
  assert.match(await other.innerText("#rp-warning"),/another tab/);
  assert.equal((await read(other,"breakfast")).paths[1].draft,"Das war alles.");
  await other.close();
  await q.evaluate(() => {
    Storage.prototype.setItem = () => {throw new Error("full")};
  });
  await q.fill("#rp-draft","Danke schön!");
  assert.match(await q.innerText("#rp-warning"),/couldn’t save/);
  assert.equal((await read(q,"breakfast")).paths[1].draft,"Das war alles.");
  await q.context().close();
  await p.context().close();
  console.log("PASS retry, audio fallback, offline edits, planner, backup restore, second tab and storage failure");
}

(async () => {
  const b = await require("playwright")[engine].launch({executablePath:process.env.CHROME_PATH});
  try {
    await all(b);
    await recovery(b);
    assert.deepEqual(errors,[]);
    console.log("PASS",engine,"German role-play");
  } finally { await b.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
