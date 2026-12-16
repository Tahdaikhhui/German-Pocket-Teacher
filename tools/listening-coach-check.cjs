// Run in fresh Playwright contexts. No real learner profile or external services.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const engine = process.env.ENGINE || "chromium";
const base = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const tasks = require("../data/listening-coach-v1.json");
const items = require("../data/listening-v10.json").items;
const coach = level => base+"listening/?level="+level+"&coach=1";
const saved = "pocket2:skills-v15:coach:";
const issues = [];
const read = (p,key) => p.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
const current = p => p.locator("[data-message]").getAttribute("data-message");
async function page(b) {
  const p = await b.newPage({viewport:{width:360,height:780}, reducedMotion:"reduce"});
  p.setDefaultTimeout(18000);
  p.on("pageerror", e=>issues.push(e.message));
  return p;
}
function content() {
  assert.deepEqual(Object.keys(tasks).sort(), items.map(x=>x.id).sort());
  for (const x of items) {
    const t = tasks[x.id];
    assert.ok(x.de.includes(t.clue) && t.clue.length > 5, x.id);
    assert.ok(!x.questions.some(q=>q.q===t.question),x.id);
    assert.equal(new Set([t.answer,...t.other]).size,3);
    assert.ok(t.model.length >= 3 && t.why && t.respond && t.meaning);
    assert.equal(items.filter(y=>x.level===y.level && tasks[y.id].focus===t.focus).length,2);
  }
}
async function exercise(b) {
  const p = await page(b);
  await p.goto(base+"listening/?level=A1");
  // One real Studio miss and a separate writing draft must survive every step.
  const x = items[0], key = "pocket2:answer-v10:"+x.id+":0";
  const bad = x.questions[0].options.find(s=>s!==x.questions[0].answer);
  await p.evaluate(([key,bad])=>{
    localStorage.setItem(key,JSON.stringify(bad));
    localStorage.setItem("pocket2:skill-draft:sample",JSON.stringify("Mein Text"));
  },[key,bad]);
  await p.reload();
  await p.click(".lc-invite a");
  assert.equal(await current(p),x.id);
  assert.match(await p.innerText(".lc-count"),/Studio retry/);
  assert.equal(await p.locator("#lc-text").isVisible(),false);
  assert.equal(await p.locator("[data-check],.lc-proof").count(),0);
  assert.ok(!(await p.innerText("#app")).includes(tasks[x.id].answer));
  await p.click("#lc-offline button");
  await p.waitForFunction(()=>document.querySelector("#lc-offline button").textContent==="Audio ready");
  await p.context().setOffline(true);
  await p.locator("[data-normal]").press("Enter");
  await p.waitForFunction(()=>document.querySelector(".lc-time progress").value>0.05);
  await p.click("[data-pause]");
  assert.equal(await p.innerText("[data-pause]"),"Resume");
  await p.click("[data-pause]");
  await p.click("[data-stop]");
  assert.equal(await p.locator("[data-check]").count(),0);
  await p.click("[data-normal]");
  await p.waitForSelector("[data-check]");
  assert.equal(await p.locator("[data-check]").isDisabled(),true);
  await p.locator('input[name="lc"][value="0"]').press("Space");
  await p.locator("[data-check]").press("Enter");
  const row = await read(p,saved+x.id);
  assert.equal(row.result,"independent");
  assert.equal(row.due-row.at,86400000);
  assert.equal(await p.innerText(".lc-proof blockquote"),"„"+tasks[x.id].clue+"“");
  await p.click('[data-part="1"]');
  await p.click("[data-undo]");
  for (const i of tasks[x.id].model.keys()) await p.click('[data-part="'+i+'"]');
  assert.match(await p.innerText(".lc-model"),/built the example/);
  await p.click("[data-next]");
  const companion = await current(p);
  assert.notEqual(companion,x.id);
  assert.equal(tasks[companion].focus,tasks[x.id].focus);
  await p.click("[data-slow]");
  await p.waitForSelector("[data-check]",{timeout:32000});
  await p.check('input[name="lc"][value="0"]');
  await p.click("[data-check]");
  assert.equal((await read(p,saved+companion)).result,"supported");
  await p.context().setOffline(false);
  await p.reload();
  assert.equal(await current(p),companion);
  assert.match(await p.innerText(".lc-proof"),/Correct with support/);
  await p.click("[data-next]");
  const third = await current(p);
  await p.click("[data-help]");
  await p.check('input[name="lc"][value="1"]');
  await p.click("[data-check]");
  assert.equal((await read(p,saved+third)).result,"miss");
  await p.click("[data-model]");
  assert.ok((await p.innerText(".lc-model")).includes(tasks[third].meaning));
  await p.click("[data-next]");
  assert.equal(await p.locator(".lc-result").count(),3);
  assert.equal(await read(p,key),bad);
  assert.equal(await read(p,"pocket2:skill-draft:sample"),"Mein Text");
  await p.goto(base+"resources/");
  const [download] = await Promise.all([p.waitForEvent("download"),p.click("#export")]);
  const buffer = fs.readFileSync(await download.path());
  const backup = JSON.parse(buffer.toString());
  assert.deepEqual(backup.storage[saved+x.id],row);
  assert.equal(backup.storage[key],bad);
  const dest = await page(b);
  await dest.goto(base+"resources/");
  await dest.waitForSelector("#restore",{state:"attached"});
  await dest.evaluate(k=>localStorage.setItem(k,JSON.stringify("Keep")),key);
  await dest.setInputFiles("#restore",{name:"work.json",mimeType:"application/json",buffer});
  await dest.waitForFunction(()=>document.querySelector("#backupState").textContent.includes("records added"));
  assert.equal(await read(dest,key),"Keep");
  assert.deepEqual(await read(dest,saved+x.id),row);
  // The optional Coach script can be unavailable without taking down home.
  await dest.route("**/coach-schedule.js*",r=>r.abort());
  await dest.goto(base);
  await dest.waitForSelector("#gpt-start");
  await dest.close();
  // Move the clock only in this isolated tab. No edits to saved due dates.
  await p.addInitScript(()=>{const now = Date.now; Date.now=()=>now()+610000;});
  await p.goto(base);
  await p.click('.desk31 a[href*="coach=1"]');
  assert.equal(await current(p),companion);
  assert.equal(await p.locator(".lc-proof,[data-check]").count(),0);
  assert.match(await p.innerText(".lc-count"),/Review/);
  await p.close();
  console.log("PASS offline normal and slow, stop, pause, reply, restore, Studio history, due reminder, additive backup");
}
async function failures(b) {
  const p=await page(b);
  await p.addInitScript(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if (k.includes("skills-v15:coach:")) throw new DOMException("Full","QuotaExceededError");
      return set.call(this,k,v);
    };
  });
  await p.route("**/*.mp3",r=>r.abort());
  await p.goto(coach("A2"));
  await p.click("[data-normal]");
  await p.waitForFunction(()=>document.querySelector("#lc-audio").textContent.includes("couldn’t"));
  assert.equal(await p.locator("[data-check]").count(),0);
  await p.click("[data-help]");
  await p.check('input[name="lc"][value="0"]');
  await p.click("[data-check]");
  assert.match(await p.innerText(".lc-proof"),/Couldn’t save/);
  assert.equal(await read(p,saved+await current(p)),null);
  await p.route("**/listening-coach-v1.json",r=>r.abort());
  await p.goto(coach("B2"));
  await p.waitForSelector("#v10Results details");
  assert.match(await p.innerText("#app"),/could not load/);
  await p.route("**/coach-schedule.js*",r=>r.abort());
  await p.goto(base);
  await p.waitForSelector("#gpt-start");
  await p.goto(base+"listening/?level=A1");
  await p.waitForSelector("#v10Results details");
  await p.close();
  console.log("PASS audio failure, storage denied and missing practice file");
}
async function bank(b) {
  const p=await page(b);
  await p.goto(coach("A1"));
  await p.waitForSelector("[data-normal]");
  const checks=await p.evaluate(async ({base,items})=>{
    const audio=await import(base+"js/study-audio.js");
    const schedule=await import(base+"js/coach-schedule.js?v=1");
    const days=[];
    let prev=null, at=Date.now();
    for (let i=0;i<6;i++) {
      const row=schedule.review(prev,"independent",at);
      days.push((row.due-at)/86400000);
      if (schedule.review(row,"independent",at+1)!==row) throw Error("Early advancement");
      at=row.due;
      prev=row;
    }
    const failed=schedule.review(prev,"miss",at);
    if (failed.stage || failed.due-at!==600000) throw Error("Reset");
    if (schedule.historyFor("item",()=>({...failed,due:-1}))) throw Error("Invalid record");
    for(const level of ["A1","A2","B1","B2"]) {
      const messages=items.filter(x=>x.level===level).map(x=>x.de);
      const buffers=await audio.prepareStudyClips(messages);
      if(!buffers || !(await audio.prepareStudyClips(messages,"de",{slow:true,prepared:buffers})))
        throw Error("Unplayable "+level);
    }
    return days;
  },{base,items});
  assert.deepEqual(checks,[1,3,7,14,30,30]);
  console.log("PASS scheduling and all "+items.length+" messages at both rates");
  // Exercise the real selection and model text for every new question.
  const seen=new Set();
  for(const level of ["A1","A2","B1","B2"]) {
    await p.goto(coach(level));
    const n=items.filter(x=>x.level===level).length;
    for(let i=0;i<n;i++) {
      const id=await current(p);
      assert.ok(!seen.has(id),id);
      seen.add(id);
      await p.click("[data-help]");
      await p.check('input[name="lc"][value="0"]');
      await p.click("[data-check]");
      assert.equal(await p.innerText(".lc-proof h3"),"Correct with support");
      assert.equal(await p.innerText("#lc-text mark"),tasks[id].clue);
      await p.click("[data-model]");
      assert.equal(await p.innerText(".lc-model [lang=de]"),tasks[id].model.join(" "));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id);
      await p.click("[data-next]");
      if ((i+1)%3===0 && i+1<n) await p.click(".lc-summary .primary");
    }
    assert.equal(await p.locator(".lc-summary .primary").count(),0);
  }
  assert.equal(seen.size,items.length);
  console.log("PASS all "+seen.size+" decisions, transcripts and replies");
  await p.close();
}
(async()=>{
  content();
  const b=await require("playwright")[engine].launch({
    executablePath:engine==="chromium"?process.env.CHROME_PATH:undefined
  });
  try {
    await exercise(b);
    await failures(b);
    await bank(b);
    assert.deepEqual(issues,[]);
    console.log("PASS "+engine);
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
