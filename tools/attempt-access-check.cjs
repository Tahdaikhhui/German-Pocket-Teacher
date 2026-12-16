const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8321/German-Pocket-Teacher/certification/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 const issues=[];
 try{
  const p=await b.newPage({viewport:{width:320,height:800},reducedMotion:'reduce'});
  await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>issues.push(e.message));
  p.setDefaultTimeout(12000);
  let scans=0;
  async function check(label){
   for(const theme of ['light','dark']){
    const result=await p.evaluate(async theme=>{
     document.documentElement.dataset.theme=theme;
     await document.fonts.ready;
     const report=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
     return report.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,150)]);
    },theme);
    if(result.length)issues.push({label,theme,result});
    scans++;
    for(const width of [320,390,768,1366]){
     await p.setViewportSize({width,height:830});
     if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))issues.push([label,theme,width,'overflow']);
    }
    await p.setViewportSize({width:320,height:800});
   }
  }
  for(const adv of [true,false]){
   const name=adv?'B2':'A1';
   await p.goto(base+(adv?'advanced/session/?level=B2&set=4&module=listening':'mock/?level=A1&test=50'));
   const start=adv?'#advStart':'#cpBegin';
   await p.waitForSelector(start);
   await check(name+' start');
   await p.focus(start);await p.keyboard.press('Enter');
   await p.waitForSelector(adv?'#advClock':'#cpClock');
   if(!adv)await p.click('[data-step="1"]');
   const choice=p.locator(adv?'input[data-q]':'input[data-answer^="h-"]').first();
   await choice.focus();await p.keyboard.press('Space');
   assert(await choice.isChecked());
   await check(name+' listening');
   if(!adv)await p.click('.cp-toolbar a');
   await p.focus(adv?'#advSubmit':'#cpSubmit');await p.keyboard.press('Enter');
   await p.waitForSelector(adv?'#advRestart':'#cpRetry');
   await p.evaluate(()=>document.querySelectorAll('main details').forEach(el=>el.open=true));
   await check(name+' review');
  }
  console.log(scans,'axe states,',scans*4,'width checks',JSON.stringify(issues));
  if(issues.length)process.exitCode=1;
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
