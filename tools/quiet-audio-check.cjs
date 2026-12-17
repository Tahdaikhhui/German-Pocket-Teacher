// Test with isolated profiles and the virtual audio output used by the browser suites.
const {strict:assert}=require("node:assert");
const engine=process.env.ENGINE||"chromium";
const root=process.env.SITE_ROOT||"http://127.0.0.1:8321/German-Pocket-Teacher/";
(async()=>{
 const browser=await require("playwright")[engine].launch({
   ...(engine==="chromium"?{executablePath:process.env.CHROME_PATH}:{}),
   ...(process.env.LIVE_PROXY?{proxy:{server:process.env.LIVE_PROXY}}:{})
 });
 try{
  for(const [width,height] of [[390,844],[1440,900]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<600,reducedMotion:"reduce"});
   p.setDefaultTimeout(process.env.SITE_ROOT?54000:20000);
   const errors=[];
   const click=q=>width<600?p.locator(q).first().tap():p.locator(q).first().click();
   const to=async page=>{
     await p.goto(root+page,{waitUntil:"domcontentloaded"});
     await p.waitForSelector("#settingsButton",{state:"attached"});
   };
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
     window.phases=[];window.unwanted=[];
     document.addEventListener('studyplay',({detail})=>phases.push(detail.status));
     const audit=()=>{
       if(document.querySelector("#settings:not([hidden])"))return;
       for(const selector of [".player","#status"]){
         const el=document.querySelector(selector);
         if(el?.getClientRects().length&&!el.hidden&&el.textContent.trim())unwanted.push(selector);
       }
     };
     new MutationObserver(audit).observe(document,{subtree:true,attributes:true,childList:true,attributeFilter:["hidden","style","data-phase"]});
   });
   const phase=s=>p.waitForSelector('.player[data-phase="'+s+'"]',{state:'attached'});
   const audit=async()=>{
     assert.deepEqual(await p.evaluate(()=>window.unwanted),[]);
     assert(await p.isHidden(".player"));
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   };
   const hear=async q=>{
     await p.evaluate(()=>phases.length=0);await click(q);await phase('playing');await audit();
   };
   const position=()=>p.evaluate(async base=>(await import(base+"js/study-audio.js")).position(),root);
   await to("practice/?card=v1");await p.waitForSelector("#reveal");
   const front=".fc-front [data-fc-audio]";
   const before=await p.locator('#reveal').boundingBox();
   await hear(front);
   const normal=await position();
   assert(normal.duration>.72);
   const after=await p.locator('#reveal').boundingBox();
   assert(Math.abs(before.y-after.y)<2);
   await click("#reveal");await phase("done");
   assert.deepEqual(await p.evaluate(()=>phases.slice(phases.indexOf("loading"))),["loading","playing","done"]);
   await hear(front+"[data-slower]");
   const slower=await position();assert(slower.duration>normal.duration*1.06);
   await click(front+"[data-slower]");await phase("stopped");
   await hear('.fc-back [data-fc-audio]');await phase("done");await audit();
   await hear(".fc-line [data-fc-audio]");await click("#got");
   await phase("stopped");await audit();
   console.log("PASS",engine,width,"word, reveal without interruption, slow, English, example, stop on rating",normal.duration,slower.duration);
   await to("review/?level=B2");await click("#atlasReveal");
   await hear('.fc-back [data-fc-audio]');
   assert((await position()).duration>=1.85);
   await click('.fc-back [data-fc-audio]');await phase('paused');await audit();
   await click('.fc-back [data-fc-audio]');await phase('playing');
   await click("#settingsButton");await p.waitForSelector("#settings .player .sound-toggle");
   assert(await p.evaluate(()=>document.querySelector('.player').scrollWidth<=document.querySelector('#settings').clientWidth));
   await click(".sound-toggle");await phase("paused");
   await click(".sound-restart");await phase("playing");
   await click(".v20-voice-stop");await phase('stopped');
   await click("#settingsButton");await audit();
   console.log("PASS",engine,width,"topic pause and resume at source, manual controls in settings");
   await to("pre-a1/?lab=alphabet");await hear('[data-fz-voice="@letter/A"]');await phase("done");await audit();
   await to("lessons/A1-01/");await hear('.gpt-sentence-pace [data-speech-pace=normal]');
   await p.keyboard.press("Escape");await phase('stopped');await audit();
   await to("listening/?level=A1");await click(".v10-study>summary");await hear("[data-play]");
   await click("[data-slow]");await phase("playing");await p.keyboard.press("Escape");await phase("stopped");await audit();
   assert.deepEqual(errors,[]);
   console.log("PASS",engine,width,"letters, lesson, listening, switching speed, Escape, no floating controls or status toast");
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
