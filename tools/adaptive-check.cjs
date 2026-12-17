// Disposable profiles only. SITE_ROOT supports a fresh root export too.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const base=process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const engine=process.env.ENGINE||"chromium";
const errors=[];
const set=async(p,fields)=>p.evaluate(rows=>{
  for (const [key,value] of Object.entries(rows)) localStorage.setItem("pocket2:"+key,JSON.stringify(value));
},fields);
const get=(p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem("pocket2:"+k)),key);
const summary=p=>p.locator("#v20Today [data-start]").evaluateAll(btns=>btns.map(a=>a.getAttribute("href")));
const plan=async p=>{await p.goto(base+"planner/");await p.waitForSelector("[data-start]")};
const page=async b=>{
  const p=await b.newPage({viewport:{width:375,height:810},reducedMotion:"reduce"});
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(12500);
  return p;
};
async function choose(p,level,minutes=30,purpose="Everyday German"){
  await p.selectOption("#v20Level",level);
  await p.selectOption("#v20Minutes",String(minutes));
  await p.selectOption("#v20Goal",purpose);
  await p.click("#v20PlanForm button");
  await p.waitForSelector("#v20PlanStatus:not(:empty)");
  const times=(await p.locator(".ap-tag").allInnerTexts()).map(s=>Number(s.match(/(\d+) min/)[1]));
  assert.equal(times.length,3);
  assert.equal(times.reduce((a,b)=>a+b,0),minutes);
  const urls=await summary(p);
  assert.equal(new Set(urls).size,3);
  assert.ok(urls.every(u=>new URL(u,base).href.startsWith(base)));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  return urls;
}
async function levels(b) {
  const p=await page(b);
  await plan(p);
  for (const [i,l] of ["Pre-A1","A1","A2","B1","B2","C1","C2"].entries()) {
    await p.setViewportSize({width:[320,360,393,768,1010,1366,375][i],height:795});
    const urls=await choose(p,l,[10,15,20,30,45,60,30][i]);
    if(l==="Pre-A1")assert.ok(urls.every(u=>u.includes("/pre-a1/")));
    else assert.ok(urls.every(u=>u.includes(l)),urls.join(" "));
  }
  for(const l of ["A1","B2"]) {
    const urls=await choose(p,l,15,"Certificate preparation");
    assert.ok(urls.some(u=>u.includes("/certification/")&&!u.includes("/mock/")));
    assert.ok((await choose(p,l,20,"Work and study")).some(u=>u.includes("/domains/")));
  }
  await p.close();
  console.log("PASS seven levels, six budgets, all three goals and responsive layout");
}
async function evidence(b){
  const p=await page(b);
  await plan(p);
  const at=Date.now()-700000;
  const draft="Ich lerne Deutsch. <b>Private</b>";
  const exam={answers:{x:"stored"},deadline:Date.now()+900000};
  const oldReading="answer-v10:r10-a1-01:0";
  await set(p,{"review:v1":{box:1,missed:true,due:at},"gram:g1":{0:0},[oldReading]:"Austria",
    "draft:w10-a1-01-1":draft,"certification:a1-50:v19":exam,
    "skills-v15:coach:l10-a1-01":{stage:0,due:at+600000,at,result:"miss"}});
  await plan(p);
  let rows=await summary(p);
  assert.ok(rows[1].includes("coach=1")&&rows[2].includes("card=v1"));
  assert.ok(!(await p.innerText("#app")).includes("Private"));
  await p.check('[data-plan-step="lesson"]');
  await set(p,{"lesson:A1-01":true});
  await p.reload();
  await p.waitForSelector(".ap-step.is-done");
  assert.deepEqual(await summary(p),rows);
  await p.locator('[data-pick="rule:g1"]').press("Enter");
  await p.click('[data-start="2"]');
  await p.waitForSelector("#g1[open]");
  assert.equal(await p.locator("#g1 [data-q]:disabled").count(),0);
  assert.deepEqual(await get(p,"gram:g1"),{0:0});
  await p.click('#g1 [data-gram-retry]');
  assert.deepEqual(await get(p,"gram:g1"),{0:0});
  await p.click('#g1 [data-a="1"]');
  await p.click('#g1 [data-check-q]');
  assert.deepEqual(await get(p,"gram:g1"),{0:1});
  await plan(p);
  await p.click('[data-pick="studio:r10-a1-01"]');
  await p.click('[data-start="2"]');
  const box='details[data-id="r10-a1-01"][open] [data-quiz="0"]';
  await p.waitForSelector(box);
  assert.equal(await p.locator(box+" [data-answer]:disabled").count(),0);
  assert.equal(await get(p,oldReading),"Austria");
  await p.click(box+' [data-answer="Spain"]');
  await p.click(box+" [data-submit-answer]");
  assert.equal(await get(p,oldReading),"Spain");
  await plan(p);
  await p.click('[data-pick="studio:w10-a1-01-1"]');
  await p.click('[data-start="2"]');
  await p.waitForSelector("details[open] textarea");
  assert.equal(await p.inputValue("details[open] textarea"),draft);
  await plan(p);
  await p.click('[data-pick="studio:s10-a1-01"]');
  await p.click('[data-start="2"]');
  await p.waitForSelector('details[data-id="s10-a1-01"][open]');
  await plan(p);
  await p.check('[data-plan-step="focus"]');
  const before=await summary(p);
  await p.click("#planRefresh");
  const after=await summary(p);
  assert.equal(after[0],before[0]);
  assert.equal(after[2],before[2]);
  assert.ok(after[1].includes("coach=1"));
  await p.click('[data-start="1"]');
  await p.waitForSelector('[data-message="l10-a1-01"]');
  await plan(p);
  await choose(p,"B1");
  assert.equal(await p.locator("input[data-plan-step]:checked").count(),0);
  await choose(p,"A1");
  assert.equal(await p.locator("input[data-plan-step]:checked").count(),2);
  assert.deepEqual(await get(p,"certification:a1-50:v19"),exam);
  await p.goto(base+"resources/");
  const [file]=await Promise.all([p.waitForEvent("download"),p.click("#export")]);
  const buffer=readFileSync(await file.path());
  const backup=JSON.parse(buffer);
  assert.ok(Object.keys(backup.storage).some(k=>k.startsWith("pocket2:atlas:route:v1:A1:")));
  const q=await page(b);
  await q.goto(base+"resources/");
  await q.setInputFiles("#restore",{name:"progress.json",mimeType:"application/json",buffer});
  await q.waitForFunction(()=>document.querySelector("#backupState").textContent.includes("records added"));
  await plan(q);
  assert.equal(await q.locator("input[data-plan-step]:checked").count(),2);
  assert.deepEqual(await summary(q),after);
  await q.addInitScript(()=>{const Base=Date; window.Date=class extends Base {
    constructor(...args) { super(...(args.length?args:[Base.now()+86400000])); }
    static now(){return Base.now()+86400000;}
  }});
  await plan(q);
  assert.equal(await q.locator("input[data-plan-step]:checked").count(),0);
  assert.ok((await summary(q))[0].includes("A1-02"));
  await q.close();await p.close();
  console.log("PASS six skills, retry safety, work in progress, manual choices, backup, midnight and exam isolation");
}
async function safeguards(b){
  const p=await page(b);
  await plan(p);
  const day=await p.getAttribute("#v20Today","data-day");
  const legacy={sig:"A1|Everyday German|30",ids:["focus"]};
  const key="atlas:v20:check:"+day;
  await set(p,{[key]:legacy});
  await plan(p);
  assert.equal(await p.isChecked('[data-plan-step="focus"]'),true);
  await p.check('[data-plan-step="lesson"]');
  assert.deepEqual(await get(p,key),legacy);
  await p.close();
  const q=await page(b);
  await plan(q);
  const due={viewed:1,items:{"0":{miss:true,correct:0,total:1,later:0,due:10}}};
  await set(q,{"recall:A2-04":due,"recall:A1-03":due,"gram:order:g1":{miss:true},"gram:g2":{0:-1}});
  await plan(q);
  assert.ok((await summary(q))[0].includes("unit=A1-03"));
  await q.click('[data-start="0"]');
  await q.waitForSelector("#scene-options button");
  assert.equal(await q.locator("#scene-options button:disabled").count(),0);
  await plan(q);
  await q.click('#v20Today a[href*="retry=1#g1"]');
  await q.waitForSelector("#g1 .gram-builder button");
  await q.close();
  const m=await page(b);
  await plan(m);
  await set(m,{"lesson:v10:w10-a1-06-1":true,"draft:w10-a1-08-2":"Am Abend",
    "draft:C1-03":"Erstens", "foundation:draft:start-03":"Hallo!"});
  await plan(m);
  const draftLinks=await summary(m);
  assert.ok(draftLinks[1].includes("w10-a1-08-2") && draftLinks[2].includes("s10-a1-06"));
  await m.click('[data-start="1"]');
  await m.waitForSelector('details[data-id="w10-a1-08-2"][open] textarea');
  assert.equal(await m.inputValue("details[open] textarea"),"Am Abend");
  await plan(m);
  assert.ok((await choose(m,"C1"))[1].includes("lesson=3&step=respond"));
  assert.ok((await choose(m,"Pre-A1"))[1].includes("unit=start-03#fzDraft"));
  await m.close();
  const r=await page(b);
  await r.route("**/reading-v10.json*",route=>route.abort());
  await r.goto(base+"planner/");
  await r.waitForSelector("#v20Today [data-plan-step]");
  assert.match(await r.innerText("#planNotice"),/regular schedule/);
  await r.close();
  const s=await page(b);
  await s.addInitScript(()=>{
    const save=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k.includes(":atlas:route:"))throw Error("Full");
      return save.call(this,k,v);
    };
  });
  await plan(s);
  await s.click('[data-plan-step="lesson"]');
  assert.match(await s.innerText("#planNotice"),/couldn’t save/);
  assert.equal(await s.isChecked('[data-plan-step="lesson"]'),false);
  await s.close();
  console.log("PASS legacy checklist, focused due lesson, word order, unavailable data and blocked storage");
}
(async()=>{
  const b=await require("playwright")[engine].launch({executablePath:engine==="chromium"?process.env.CHROME_PATH:undefined});
  try {
    await levels(b);
    await evidence(b);
    await safeguards(b);
    assert.deepEqual(errors,[]);
    console.log("PASS",engine);
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
