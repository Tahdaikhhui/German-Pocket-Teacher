// Run with ENGINE=chromium|firefox|webkit against a local static server.
// All storage, tab races and failure simulations are confined to disposable profiles.
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {gunzipSync}=require("node:zlib");
const path=require("node:path");
const engine=process.env.ENGINE||"chromium";
const root=process.env.SITE_ROOT||"http://127.0.0.1:8321/German-Pocket-Teacher/";
const errors=[];
const failures=[];
const read=(p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem("pocket2:"+k)),key);
const save=(p,k,v)=>p.evaluate(([k,v])=>localStorage.setItem("pocket2:"+k,JSON.stringify(v)),[k,v]);
const listen=async(p,sel)=>{
  await p.click(sel);
  await p.waitForSelector(".player[data-phase=playing]",{state:"attached"});
  assert(await p.isHidden(".player"));
  await p.waitForSelector(".player[data-phase=done]",{state:"attached"});
};
const go=async(p,s,sel=".fc-prompt")=>{
  await p.goto(root+s,{waitUntil:"domcontentloaded"});
  await p.waitForSelector(sel);
};
const fits=async(p,label)=>{
  await p.evaluate(()=>document.fonts.ready);
  const diff=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(diff<=1, label+" horizontal overflow "+diff);
};
async function check(b,name,fn,touch=true) {
  const ctx=await b.newContext({viewport:{width:1366,height:768},reducedMotion:"reduce",hasTouch:touch});
  ctx.setDefaultTimeout(18000);
  await ctx.addInitScript(()=>{if(location.protocol.startsWith("http"))localStorage.setItem("pocket2:welcome-seen","true")});
  ctx.on("page",p=>p.on("pageerror",e=>errors.push([p.url(),e.message])));
  try {await fn(await ctx.newPage(),ctx);console.log("PASS",name)}
  catch(e){console.error("FAIL",name,e);failures.push(name)}
  finally{await ctx.close()}
}

(async()=>{
  const b=await require("playwright")[engine].launch({executablePath:engine==="chromium"?process.env.CHROME_PATH:undefined});
  try{
    console.log(engine,b.version());
    await check(b,"responsive cards, rating controls, grid, settings and touch",async p=>{
      await go(p,"practice/");
      for(const [width,height] of [[320,700],[390,844],[768,1024],[1024,768],[1280,800],[1366,768],[1440,900],[1536,864],[1920,1080]]){
        await p.setViewportSize({width,height});
        await p.evaluate(()=>scrollTo(0,0));
        await fits(p,"first card "+width);
        const reveal=await p.locator("#reveal").boundingBox();
        const dock=await p.locator(".dock").boundingBox();
        assert(reveal.y+reveal.height<=(dock?.y??height)+1,"Reveal covered "+width);
        const a=await p.locator(".fc-card").boundingBox(),side=await p.locator("#fc-aside").boundingBox();
        assert(width>=916?side.x>a.x+a.width:side.y>a.y+a.height,"layout "+width);
        await p.tap("#reveal");
        assert.equal(await p.locator("[data-grade]").count(),4);
        const grade=await p.locator(".fc-grade").boundingBox();
        assert(grade.y+grade.height<=(dock?.y??height)+1,"Ratings covered "+width);
        await fits(p,"revealed "+width);
        await p.tap("#fc-options");await fits(p,"customise "+width);
        await p.keyboard.press("Escape");
        await p.reload({waitUntil:"domcontentloaded"});await p.waitForSelector("#reveal");
      }
      await go(p,"library/","#entry-v1");
      for(const [width,height] of [[320,700],[390,844],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080]]){
        await p.setViewportSize({width,height});await fits(p,"word bank "+width);
        const n=await p.locator("#cards").evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(" ").length);
        assert.equal(n,width<=700?1:width<=1100?2:3);
      }
    });
    await check(b,"recall, keyboard undo, retry without rescheduling, and same-day resume",async p=>{
      await go(p,"practice/");
      assert.equal(await p.innerText(".fc-prompt"),"Hallo");
      assert(await p.isHidden("#answer h3"));
      await p.keyboard.press("Space");assert.equal(await p.innerText("#answer h3"),"hello");
      await p.keyboard.press("3");
      assert.equal((await read(p,"review:v1")).box,1);
      await p.keyboard.press("u");
      assert.equal(await read(p,"review:v1"),null);
      assert.match(await p.innerText(".fc-goal"),/0 of 3/);
      await p.keyboard.press("Space");await p.keyboard.press("1");
      const missed=await read(p,"review:v1");assert(missed.missed);
      const next=await p.innerText(".fc-prompt");
      await go(p,"","main .study-strip");assert.match(await p.innerText("main .study-strip"),/2 left/);
      await p.click("main .study-strip");await p.waitForSelector("#reveal");
      assert.equal(await p.innerText(".fc-prompt"),next);
      await p.keyboard.press("Space");await p.keyboard.press("2");
      await p.keyboard.press("Space");await p.keyboard.press("4");
      assert.match(await p.innerText(".fc-goal"),/3 of 3/);
      await p.click("#fc-retry");await p.click("#reveal");await p.click("#got");
      assert.deepEqual(await read(p,"review:v1"),missed);
      await p.click("#fc-next");
      assert.notEqual(await p.innerText(".fc-prompt"),"Hallo");
      await p.click("#fc-goal-edit");await p.click('[data-target="5"]');
      assert.equal(await read(p,"goal"),5);
      assert.match(await p.innerText(".fc-goal"),/3 of 5/);
      await go(p,"practice/?deck=missed");
      assert.equal(await p.innerText(".fc-prompt"),"Hallo");
      await p.click("#reveal");await p.click("#easy");
      assert.deepEqual(await read(p,"review:v1"),missed);
      await save(p,"review:v1",{...missed,due:1});
      await go(p,"practice/?deck=due&level=all");
      assert.equal(await p.innerText(".fc-prompt"),"Hallo");
      await p.click("#reveal");await p.click("#got");
      assert.equal((await read(p,"review:v1")).missed,false);
      await p.click("#fc-undo");
      assert.equal((await read(p,"review:v1")).due,1);
    });
    await check(b,"bookmark, slow and normal playback, personal note, direct lookup and saved deck",async p=>{
      await go(p,"library/?q=Hallo","#entry-v1");
      await p.click("#entry-v1 [data-save]");
      await p.click("#bank-saved");
      assert.equal(await p.locator("#cards article").count(),1);
      await p.click("#entry-v1 .word-toggle");
      await p.fill("#entry-v1 textarea","Meine Notiz <b>ok</b>");
      await listen(p,"#entry-v1 [data-word-lang=de][data-word-pace=slow]");
      await p.click("#bank-practise");await p.waitForSelector("#reveal");
      assert.equal(await p.getAttribute("#fc-mark","aria-pressed"),"true");
      await listen(p,".fc-front [data-fc-audio]:not([data-slower])");
      await listen(p,".fc-front [data-slower]");
      await p.click("#reveal");assert.match(await p.innerText(".fc-context"),/<b>ok<\/b>/);
      await p.locator(".fc-line .german-term").first().click();
      await p.locator("[data-lens-save]").first().click();await p.click("#lensClose");
      assert.equal(await read(p,"save:v1"),false);
      assert.equal(await p.getAttribute("#fc-mark","aria-pressed"),"false");
      await go(p,"practice/?card=v175");await p.click("#reveal");
      assert.ok((await p.innerText("#answer h3")).trim().length);
      await p.click("#fc-skip");assert.equal(await read(p,"review:v175"),null);
      await go(p,"library/?saved=1","#cards");assert.equal(await p.locator("#cards article").count(),0);
      await p.click("#vocabReset");await p.click("#bank-options");await p.selectOption("#direction","de");
      await p.fill("#search","Hallo");await p.waitForSelector("#entry-v1");
    });
    await check(b,"custom round, ungraded skip, separate topic schedule, shared progress",async p=>{
      await go(p,"practice/");await p.click("#fc-options");
      await p.selectOption("#rl","A2");await p.selectOption("#fc-size","5");await p.selectOption("#task","reverse");
      await p.click("#start");assert.match(await p.innerText("#fc-position"),/1 \/ 5/);
      assert.equal(await p.getAttribute(".fc-prompt","lang"),"en");
      await p.click("#reveal");await p.click("#got");await p.click("#fc-skip");
      await go(p,"review/?level=B1&kind=vocabulary&size=3");
      const key=(await read(p,"atlas:round:v1:topics")).ids[0];
      assert(key.startsWith("v:"));
      await p.click("#fc-mark");await p.click("#atlasReveal");await p.click("#got");
      const first=await read(p,"atlas:card:"+key);
      assert.equal(first.grade,"good");assert.equal(await read(p,"review:"+key),null);
      assert.match(await p.innerText(".fc-goal"),/2 of 3/);
      await go(p,"insights/","main .study-strip");assert.match(await p.innerText("main .study-strip"),/2 of 3/);
      assert.equal(await p.locator(".v13-stat").nth(2).locator("strong").innerText(),"2");
      await go(p,"review/?deck=saved&level=all");await p.click("#atlasReveal");await p.click("#easy");
      assert.deepEqual(await read(p,"atlas:card:"+key),first);
      await go(p,"practice/");assert.match(await p.innerText("#fc-position"),/3 \/ 5/);
    });
await check(b,"five active exercises and no grade before checking",async p=>{
      await go(p,"practice/?card=v1&task=gap","#typed");
      assert(!(await p.innerText(".fc-cloze")).includes("Hallo"));
      await p.fill("#typed","Hallo");await p.press("#typed","Enter");
      assert.equal((await read(p,"review:v1")).missed,false);
      await p.click("#fc-advance");assert.match(await p.innerText("#session"),/1 of 1/);
      await go(p,"practice/?card=v2&task=type","#typed");
      await p.fill("#typed","Test");await p.press("#typed","Enter");
      assert.equal((await read(p,"review:v2")).missed,true);
      assert.match(await p.innerText("#answer"),/Guten Morgen/);
      await p.click("#fc-undo");assert.equal(await read(p,"review:v2"),null);
      await go(p,"practice/?task=order","#available");
      const n=await p.locator("[data-add]").count();assert(n>=3);
      for(let i=0;i<n;i++)await p.click('[data-add="'+i+'"]');
      await p.click("#judge");assert.match(await p.innerText("#answer"),/Correct/);
      for(const task of ["meaning","listen"]){
        await go(p,"practice/?card=v3&task="+task);
        if(task==="listen"){
          assert.equal(await p.locator("[data-a]").count(),0);
          await p.click("#reviewPlay");
        }
        await p.waitForSelector("[data-a]");assert.equal(await p.locator("[data-a]").count(),4);
        const before=await read(p,"review:v3");
        await p.locator("[data-a]").first().click();
        assert.deepEqual(await read(p,"review:v3"),before);
        await p.click("[data-check-q]");await p.waitForSelector("#fc-advance");
        assert.ok((await read(p,"review:v3")).due>0);
      }
    });
    await check(b,"touch menu, lesson decks, focus, jump and draft safety",async p=>{
      await p.setViewportSize({width:390,height:844});
      await go(p,"lessons/A1-01/",".lesson-cards");
      await p.tap("#quick-practice");await p.tap("#quick-practice-panel nav a");
      await p.waitForSelector("#reveal");
      await go(p,"lessons/A1-01/",".lesson-cards");
      await p.fill("#draft","Ich übe weiter.");await p.tap("#study-focus");
      assert(await p.isHidden(".mast"));assert(await p.isVisible("#study-jump"));
      await p.selectOption("#study-jump","1");await p.tap("#study-focus");
      assert.equal(await p.inputValue("#draft"),"Ich übe weiter.");
      await p.tap(".lesson-cards");await p.waitForSelector(".fc-prompt");
      assert.equal(new URL(p.url()).searchParams.get("lesson"),"A1-01");
      const data=JSON.parse(gunzipSync(readFileSync(path.join(__dirname,"../data/lessons.v2.json.gz"))));
      const rows=await p.evaluate(async root=>{
        const [{wordPool},core]=await Promise.all([import(root+"js/card-pool.js?v=1"),import(root+"js/core.js")]);
        const {groups,entries}=wordPool(...await Promise.all(["lexicon.v2","reference.v2","lessons.v2"].map(core.data)));
        const pool=new Map(entries.map(x=>[x.id,x]));
        return [...groups.entries()].map(([k,v])=>[k,v.ids.map(id=>[pool.get(id).de,pool.get(id).en])]);
      },root);
      assert.equal(rows.length,103);
      assert.deepEqual(rows,data.units.map(u=>[u.id,u.vocabulary.map(x=>[x.de,x.en])]));
      assert.equal(await p.innerText(".fc-prompt"),rows[0][1][0][0]);
      await p.tap("#reveal");await p.tap("#got");await p.reload({waitUntil:"domcontentloaded"});
      await p.waitForSelector(".fc-prompt");assert.equal(await p.innerText(".fc-prompt"),rows[0][1][1][0]);
      await go(p,"lessons/B2-25/",".lesson-cards");await p.tap(".lesson-cards");await p.waitForSelector(".fc-prompt");
      await fits(p,"B2 lesson");assert.equal(await p.innerText(".fc-prompt"),rows.at(-1)[1][0][0]);
    });
    await check(b,"desktop search shortcuts, mouse controls, focus and shortcut preference",async p=>{
      await p.setViewportSize({width:1440,height:900});
      await go(p,"practice/");
      for(const shortcut of ["Control+k","Meta+k"]){
        await p.keyboard.press(shortcut);
        await p.fill("#atlasGlobalQuery","saved cards");
        assert.match(await p.locator(".atlas-result").first().getAttribute("href"),/deck=saved/);
        await p.keyboard.press("Escape");
      }
      await p.click("#study-focus");await p.click("#reveal");
      await p.keyboard.press("Escape");
      assert(await p.isVisible(".mast"));
      await p.click("#fc-options");await p.uncheck("#fc-hotkey");await p.click(".fc-close");
      await p.keyboard.press("3");assert(await p.isVisible("#got"));
      await p.click("#got");assert.equal((await read(p,"review:v1")).box,1);
      await p.reload({waitUntil:"domcontentloaded"});await p.waitForSelector("#reveal");
      await p.keyboard.press("Space");assert(await p.isVisible("#reveal"));
      await p.click(".practice-menu");await p.click('#practice-pop a[href$="/review/"]');
      await p.waitForSelector("#atlasReveal");await fits(p,"desktop navigation");
    },false);
    await check(b,"two tabs, stale ratings, undo conflict and storage write failures",async (p,ctx)=>{
      await go(p,"practice/?card=v1");
      const q=await ctx.newPage();await go(q,"practice/?card=v1");
      await p.click("#reveal");await p.click("#got");
      const saved=await read(p,"review:v1");await q.click("#reveal");await q.click("#again");
      assert.match(await q.innerText("#fc-warning"),/another tab/);
      assert.deepEqual(await read(q,"review:v1"),saved);
      await save(q,"review:v1",{...saved,box:3});
      await p.click("#fc-undo");assert.match(await p.innerText("#fc-warning"),/undo/);
      assert.equal((await read(p,"review:v1")).box,3);
      await go(p,"practice/?card=v2");
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error("quota")};});
      await p.click("#reveal");await p.click("#got");
      assert.match(await p.innerText("#fc-warning"),/not saved/);assert(await p.isVisible("#got"));
      assert.equal(await read(p,"review:v2"),null);
      await p.click("#fc-skip");assert.match(await p.innerText("#session"),/skipped/);
    });
    assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
    console.log("PASS",engine,"flashcards and study navigation");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
