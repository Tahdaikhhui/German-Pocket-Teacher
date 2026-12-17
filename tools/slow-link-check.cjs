// Cold browser profiles. This measures time to the relevant controls and
// playback, independent of Lighthouse and outside any existing learner profile.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 const root=process.env.SITE_ROOT||'http://127.0.0.1:8321/German-Pocket-Teacher/';
 try{
  for (const [url,target,go,ready] of [
   ['','main h1'],
   ['lessons/A1-01/','#saveDraft','.gpt-sentence-pace button[data-speech-pace=normal]','button[data-playing=playing]'],
   ['library/?q=Haus','main h1'],
   ['practice/','#reveal','.fc-front [data-fc-audio]','button[data-playing=playing]'],
   ['review/','#atlasReveal','.fc-back [data-fc-audio]','button[data-playing=playing]'],
   ['listening/','details.v10-study summary','[data-play]','button[data-playing=playing]'],
   ['certification/mock/?level=A1&test=50','#cpBegin','#cpBegin','#cpClock'],
   ['certification/mock/?level=A2&test=50','#cpBegin','#cpBegin','#cpClock'],
   ['certification/advanced/session/?level=B2&set=4&module=listening','#advStart','#advStart','#advClock']
  ]){
   const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
   try{
    const c=await p.context().newCDPSession(p);
    await c.send('Network.enable');
    await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
    await p.addInitScript(()=>{
      window.shifts=0;
      new PerformanceObserver(l=>l.getEntries().forEach(x=>{if(!x.hadRecentInput)window.shifts+=x.value})).observe({type:'layout-shift',buffered:true});
    });
    const t=Date.now();
    await p.goto(root+url,{waitUntil:'commit'});
    await p.locator(target).first().waitFor({timeout:25000});
    const visible=Date.now()-t;
    await p.waitForTimeout(450);
    const shifts=await p.evaluate(()=>window.shifts);
    if(url==='listening/')await p.locator(target).first().tap();
    if(url==='review/'||url==='practice/')await p.locator(target).tap();
    const start=Date.now();
    if(go){
      await p.locator(go).first().tap({timeout:7000});
      await p.waitForSelector(ready,{timeout:20000});
    }
    console.log(JSON.stringify({url,visible_ms:visible,shift_sum:shifts,action_ms:go?Date.now()-start:null}));
   }catch(e){
    console.log(url,e.message.slice(0,145),await p.locator('#cpAudioReadiness,#advPreflight').allTextContents());
    process.exitCode=1
   }finally{await p.close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
