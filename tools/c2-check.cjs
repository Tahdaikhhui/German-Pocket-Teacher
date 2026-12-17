// Run against a local server from a clean, disposable profile for each engine.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const units = require("../data/c2-v1.json");
const recordings = require("../data/seminars.json");
const root = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const course = root+"courses/C2/";
const engine = process.env.ENGINE || "chromium";
const errors = [];
const read = (p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem("pocket2:"+k)),key);
const draft = "Ein Satz für die Überarbeitung. <Text> & „Prüfung“.";
const first = units["C2-01"];
function content() {
  const rows = Object.values(units);
  assert.equal(rows.length,16);
  const unique = (list,n) => {
    assert.ok(list.every(t=>typeof t==="string" && t.trim().length));
    assert.equal(new Set(list).size,n);
  };
  unique(rows.map(r=>recordings[r.audio].clip),16);
  unique(rows.flatMap(r=>r.phrases.map(([text])=>text)),32);
  unique(rows.flatMap(r=>r.items.map(q=>q.prompt)),48);
  for (const k of ["text","stem","writing","model","insight","speak","objection","criterion","craft","reply","reflection"])
    unique(rows.map(r=>r[k]),16);
  for (let i=1;i<=16;i++) {
    const r=units["C2-"+String(i).padStart(2,"0")];
    const len=r.model.trim().split(/\s+/).length;
    const [min,max]=i===16?[260,310]:i%4?[125,165]:[210,260];
    assert.ok(len>=min && len<=max,"Writing model "+i);
    assert.equal(r.items.length,3);
    for(const q of r.items) {
      assert.ok([0,1,2].includes(q.correct));
      unique(q.options,3);
      unique(q.reasons,3);
    }
    assert.equal(r.phrases.length,2);
    for(const [term,hint] of r.phrases) {
      assert.ok(hint);
      assert.equal(r.text.split(term).length,2);
    }
  }
  console.log("PASS course data, 16 sources and models, 48 question sets, 32 expressions");
}
async function page(browser) {
  const ctx=await browser.newContext({viewport:{width:320,height:800},reducedMotion:"reduce"});
  await ctx.addInitScript(()=>localStorage.setItem("pocket2:welcome-seen","true"));
  const p=await ctx.newPage();
  p.setDefaultTimeout(19000);
  p.on("pageerror",e=>errors.push(e.message));
  return p;
}
async function fits(p,s) {
  const delta=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(delta<=1,s+" overflows by "+delta+"px");
}
async function answer(p,row,i) {
  const host=p.locator('[data-question="'+i+'"]');
  const q=row.items[i];
  assert.equal(await host.locator("h2").innerText(),q.prompt);
  for (const n of [(q.correct+1)%3,(q.correct+2)%3,q.correct]) {
    await host.locator('[data-opt="'+n+'"]').click();
    const result=host.locator(".sem-feedback");
    assert.equal(await result.getAttribute("data-result"),n===q.correct?"yes":"no");
    assert.ok((await result.innerText()).includes(q.reasons[n]));
  }
}
async function all(browser) {
  const p=await page(browser);
  await p.goto(root);
  await p.click("[data-stage=C2].station");
  await p.waitForSelector(".c2-item");
  assert.equal(await p.locator(".c2-item").count(),16);
  assert.equal(await p.locator(".c2-group").count(),4);
  await fits(p,"directory");
  await p.fill("#c2-search","Wer im Verzeichnis fehlt");
  assert.equal(await p.locator(".c2-item:visible").count(),1);
  await p.fill("#c2-search","zzzmissing");
  assert.ok(await p.isVisible("#c2-empty"));
  await p.fill("#c2-search","");
  await p.click("#c2-start");
  let i=0;
  for (const [id,row] of Object.entries(units)) {
    i++;
    await p.waitForSelector('[data-question="0"]');
    assert.equal(new URL(p.url()).searchParams.get("lesson"),String(i));
    assert.equal(await p.locator("#sem-panel-0 .c2-prose").textContent(),row.text.replace(/\n\n/g,""));
    if(i%4===0) await p.click("#theme");
    await answer(p,row,0);
    await fits(p,id+" reading");
    await p.click("#c2-forward");
    assert.ok(await p.isHidden("#transcript p"));
    for(const speed of ["normal","slow"]) {
      await p.click('[data-seminar-play="'+speed+'"]');
      await p.waitForSelector(".player[data-phase=playing]",{state:"attached"});
    assert.ok(await p.isHidden(".player"));
      await p.keyboard.press("Escape");
    }
    await p.click("#transcript summary");
    assert.equal(await p.innerText("#transcript p"),recordings[row.audio].questions[1].text);
    await answer(p,row,1);
    await fits(p,id+" listening");
    await p.click("#c2-forward");
    await answer(p,row,2);
    for (const [n,[phrase]] of row.phrases.entries()) {
      const form=p.locator(".sem-gap").nth(n);
      await form.locator("input").fill(phrase);
      await form.locator(".primary").click();
      assert.equal(await read(p,"atlas:expression:"+id+":"+n),true);
    }
    await fits(p,id+" expressions");
    await p.click("#c2-forward");
    await p.fill("#c2-draft",draft+id);
    if(i===1 || i===16) await p.reload();
    assert.equal(await p.inputValue("#c2-draft"),draft+id);
    await p.click("#c2-model summary");
    assert.equal(await p.locator("#c2-model .c2-prose").textContent(),row.model.replace(/\n\n/g,""));
    await fits(p,id+" writing");
    await p.click("#c2-forward");
    assert.ok(await p.isDisabled("#c2-finish"));
    assert.ok(await p.isHidden("#c2-objection > .c2-prose"));
    await p.click("#c2-objection > summary");
    assert.equal(await p.innerText("#c2-objection > .c2-prose"),row.objection);
    assert.ok(await p.isHidden("#c2-reply .c2-prose"));
    await p.click("#c2-reply summary");
    assert.equal(await p.innerText("#c2-reply .c2-prose"),row.reply);
    assert.equal(await p.innerText("#c2-reply b"),row.reflection);
    await fits(p,id+" speaking");
    for (const f of await p.locator("[data-self]").all()) await f.check();
    await p.click("#c2-finish");
    assert.equal(await read(p,"lesson:"+id),true);
    console.log("PASS",id,"all answers, playback at both speeds, transcript, phrases, draft, model, objection, spoken reply and completion");
    await p.click("#c2-follow");
  }
  await p.waitForSelector(".c2-item");
  assert.match(await p.innerText(".c2-index .sem-row"),/16 \/ 16/);
  await p.goto(course+"?practice=phrases");
  assert.match(await p.innerText("#c2-deck h2"),/of 32/);
  await p.selectOption("#c2-filter","3");
  assert.match(await p.innerText("#c2-deck h2"),/of 8/);
  await fits(p,"phrase deck");
  await p.selectOption("#c2-filter","weak");
  assert.match(await p.innerText("#c2-deck"),/All expressions recalled/);
  await p.goto(root+"academy/?review=1");
  await p.waitForSelector('#miss31 a[href*="C2/"]');
  await p.evaluate(()=>{
    const k="pocket2:recall:C2-01", v=JSON.parse(localStorage.getItem(k));
    v.items[0].due=1;
    localStorage.setItem(k,JSON.stringify(v));
  });
  await p.goto(root+"scenarios/?review=1&unit=C2-01");
  await p.waitForSelector("#scene-options");
  assert.equal(await p.innerText("#app h1"),first.items[0].prompt);
  await p.click('[data-choice="'+first.items[0].correct+'"]');
  assert.equal((await read(p,"recall:C2-01")).items[0].miss,false);
  await p.context().close();
  console.log("PASS directory, final project, phrase filters, notebook and spaced return");
}
async function recovery(browser) {
  const p=await page(browser);
  await p.goto(root+"academy/?level=C2");
  await p.waitForSelector("#c2-start");
  await p.click("#atlasSearchButton");
  await p.fill("#atlasGlobalQuery","In aller Bescheidenheit");
  await p.waitForSelector('.atlas-result[href*="C2/?lesson=1"]');
  await p.goto(course+"?practice=phrases");
  await p.click("[data-reveal]");
  await p.fill(".sem-gap input",first.phrases[0][0]);
  await p.click(".sem-gap .primary");
  assert.notEqual(await read(p,"atlas:expression:C2-01:0"),true);
  await p.route("**/*.mp3*",r=>r.abort());
  await p.goto(course+"?lesson=1&step=listen");
  await p.click("[data-seminar-play=normal]");
  await p.waitForFunction(()=>document.querySelector("#clip-status").textContent.includes("unavailable"));
  await p.context().setOffline(true);
  await p.click("#transcript summary");
  await p.click('[data-question="1"] [data-opt="'+first.items[1].correct+'"]');
  assert.equal((await read(p,"recall:C2-01")).items[1].miss,true);
  await p.click('[data-step="3"]');
  await p.fill("#c2-draft",draft);
  await p.context().setOffline(false);
  await p.goto(root);
  await p.waitForSelector('#gpt-start[href*="C2/?lesson=1&step=respond"]');
  await p.goto(root+"planner/");
  await p.waitForSelector("[data-start]");
  await p.selectOption("#v20Level","C2");
  await p.click("#v20PlanForm button");
  await p.waitForSelector('#v20Today a[href*="C2/?lesson=1&step=respond"]');
  await p.goto(root+"resources/");
  const [file] = await Promise.all([p.waitForEvent("download"),p.click("#export")]);
  const buffer = fs.readFileSync(await file.path());
  assert.equal(JSON.parse(buffer).storage["pocket2:draft:C2-01"],draft);
  const q=await page(browser);
  await q.goto(root+"resources/");
  await q.setInputFiles("#restore",{name:"test.json",mimeType:"application/json",buffer});
  await q.waitForFunction(()=>document.querySelector("#backupState").textContent.includes("records added"));
  await q.goto(course);
  await q.click("#c2-start");
  await q.waitForSelector("#c2-draft");
  assert.equal(await q.inputValue("#c2-draft"),draft);
  const other=await q.context().newPage();
  await other.goto(q.url());
  await other.waitForSelector("#c2-draft");
  await q.fill("#c2-draft","Erster Entwurf.");
  await other.fill("#c2-draft","Zweiter Entwurf.");
  assert.match(await other.innerText("#c2-warn"),/preserved/);
  assert.equal(await read(other,"draft:C2-01"),"Erster Entwurf.");
  await other.close();
  await q.evaluate(()=>{ Storage.prototype.setItem=()=>{throw new Error("full")}; });
  await q.fill("#c2-draft","Dritter Entwurf.");
  assert.match(await q.innerText("#c2-warn"),/not saved/);
  assert.equal(await read(q,"draft:C2-01"),"Erster Entwurf.");
  await q.context().close();
  await p.context().close();
  console.log("PASS search, assisted recall, unavailable audio, offline edits, resume, planner, backup, tab conflict and storage failure");
}

(async()=>{
  content();
  const b=await require("playwright")[engine].launch({executablePath:process.env.CHROME_PATH});
  try {
    await recovery(b);
    await all(b);
    assert.deepEqual(errors,[]);
    console.log("PASS",engine,"C2 German");
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
