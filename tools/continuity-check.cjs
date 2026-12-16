// Local only. New isolated profiles. Never point this at real learner storage.
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const path=require('node:path');
const engine=process.env.ENGINE||'chromium';
const type=require('playwright')[engine];
const opts=engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{};
const base='http://127.0.0.1:8321/German-Pocket-Teacher/certification/';
const read=(p,k)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),k);
async function expire(p,end){
  await p.evaluate(t=>{
    Date.now=()=>t+5;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
  },end);
}
async function writes(p,fail){
  await p.evaluate(bad=>{
    window.originalSet??=Storage.prototype.setItem;
    Storage.prototype.setItem=bad?function(k,v){
      if(k.startsWith('pocket2:certification:'))throw new DOMException('full','QuotaExceededError');
      originalSet.call(this,k,v);
    }:originalSet;
  },fail);
}
(async()=>{
  const b=await type.launch(opts);
  const errors=[];
  try {
    const c=await b.newContext({viewport:{width:360,height:800},reducedMotion:'reduce'});
    const page=async()=>{
      const p=await c.newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('dialog',d=>d.accept());
      return p;
    };
    for(const adv of [true,false]){
      const p=await page();
      const key='pocket2:certification:'+(adv?'advanced:B2:4:writing':'a1-50:v19');
      const url=base+(adv?'advanced/session/?level=B2&set=4&module=writing':'mock/?level=A1&test=50');
      await p.goto(url);
      await p.click(adv?'#advStart':'#cpBegin');
      await p.waitForSelector(adv?'#advClock':'#cpClock');
      if(!adv)await p.click('[data-step="2"]');
      const input=adv?'#advDraft':'#draft-0', counter=adv?'#advWordCount':'#wordcount-0';
      const draft=a=>adv?a.draft:a.writing[0];
      await p.fill(input,'Erste Fassung');
      const initial=await read(p,key);
      await writes(p,true);
      await p.fill(input,'Die neue Fassung');
      assert.match(await p.innerText(counter),/not saved/i);
      assert.equal(draft(await read(p,key)),'Erste Fassung');
      await writes(p,false);
      await p.click('[data-save-warning] button');
      assert.equal(draft(await read(p,key)),'Die neue Fassung');
      await p.reload(); await p.waitForSelector(input);
      assert.equal(await p.inputValue(input),'Die neue Fassung');
      assert.equal((await read(p,key)).deadline,initial.deadline);
      await writes(p,true);
      await expire(p,initial.deadline);
      await p.waitForSelector('[data-save-warning]');
      assert.match(await p.innerText('h1'),/not saved/i);
      await writes(p,false);await p.click('[data-save-warning] button');
      const final=await read(p,key);
      assert.equal(final.status,'expired');
      assert.equal(draft(final),'Die neue Fassung');
      await expire(p,initial.deadline+2000);
      assert.deepEqual(await read(p,key),final);
      await p.close();
      console.log('PASS',engine,key,'draft failure, retry, reload, suspended expiry, submission retry, idempotence');
    }
    const p=await page(), q=await page();
    const url=base+'advanced/session/?level=B1&set=2&module=reading';
    const key='pocket2:certification:advanced:B1:2:reading';
    for(const tab of [p,q]){await tab.goto(url);await tab.waitForSelector('#advStart')}
    await q.click('#advStart');
    await p.waitForSelector('[data-save-warning]');
    assert(await p.isDisabled('#advStart'));
    await p.reload();await p.waitForSelector('#advClock');
    await q.locator('input[data-q]').first().check();
    await p.waitForSelector('[data-save-warning]');
    assert(await p.isDisabled('#advSubmit'));
    const saved=await read(q,key);
    await q.evaluate(t=>{
      Date.now=()=>t+10;
      document.querySelectorAll('[data-q]')[1].click();
    },saved.deadline);
    assert.deepEqual((await read(q,key)).answers,saved.answers);
    assert.equal((await read(q,key)).status,'expired');
    console.log('PASS',engine,'stale tab, late input');
    const z=await page();
    await z.goto(base+'mock/?level=A2&test=50');
    await z.waitForSelector('#cpBegin');
    await z.evaluate(()=>{
      const C=window.AudioContext||window.webkitAudioContext;
      window.realCtx=C;
      window.AudioContext=class extends C {
        async decodeAudioData(){return this.createBuffer(1,16000*140,16000)}
      };
    });
    await z.click('#cpBegin');
    await z.waitForFunction(()=>document.querySelector('#cpAudioReadiness').textContent.includes('timer has not started'));
    assert.equal(await read(z,'pocket2:certification:a2-50:v19'),null);
    await z.evaluate(()=>window.AudioContext=window.realCtx);
    await z.click('#cpBegin');await z.waitForSelector('#cpClock');
    await z.click('[data-step="1"]');
    assert.equal(await z.locator('[data-track-panel] details,[data-model-play]').count(),0);
    await z.route('**/*.mp3',r=>r.abort());
    const attempt=await read(z,'pocket2:certification:a2-50:v19');
    await z.reload();await z.getByRole('button',{name:'Retry listening audio'}).waitFor();
    assert(await z.locator('[data-device-track]').first().isDisabled());
    await z.unroute('**/*.mp3');await z.getByRole('button',{name:'Retry listening audio'}).click();
    await z.waitForFunction(()=>document.querySelector('#cpResumeAudioStatus').textContent.includes('is ready'));
    await c.setOffline(true);
    for(const btn of await z.locator('[data-device-track]').all()){
      await btn.click();
      await z.waitForFunction(()=>Array.from(document.querySelectorAll('[data-track-status]')).some(el=>el.textContent.includes('Playing')));
      await z.locator('[data-stop-track]').first().click();
    }
    await c.setOffline(false);
    assert.equal((await read(z,'pocket2:certification:a2-50:v19')).deadline,attempt.deadline);
    await z.click('.cp-toolbar a');
    await z.click('#cpSubmit');
    await z.waitForSelector('#cpRetry');
    assert.equal(await z.locator('[data-review-track]').count(),4);
    await c.setOffline(true);
    await z.locator('[data-review-track]').first().evaluate(el=>el.closest('details').open=true);
    await z.locator('[data-replay="slow"]').first().click();
    await z.waitForFunction(()=>document.querySelector('[data-review-track] [role=status]').textContent.includes('Playing'));
    await c.setOffline(false);
    console.log('PASS',engine,'review replay after offline submission');
    console.log('PASS',engine,'silent file rejected, reload outage, retry, all A2 Mock 50 tracks buffered offline');
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
  const dir=mkdtempSync(path.join(require('node:os').tmpdir(),'academy-'));
  const url=base+'mock/?level=A1&test=49',key='pocket2:certification:a1-49:v19';
  let prior;
  try {
    for(const restart of [false,true]){
      const context=await type.launchPersistentContext(dir,opts);
      try {
        const p=await context.newPage();p.setDefaultTimeout(14000);await p.goto(url);
        if(!restart)await p.click('#cpBegin');
        await p.waitForSelector('#cpClock');
        if(!restart){
          await p.locator('input[data-answer]').first().check();
          await p.click('[data-step="2"]');await p.fill('#draft-0','Guten Tag!');
          prior=await read(p,key);
        } else {
          const restored=await read(p,key);
          assert.equal(restored.deadline,prior.deadline);
          assert.deepEqual(restored.answers,prior.answers);
          assert.equal(await p.inputValue('#draft-0'),'Guten Tag!');
        }
      } finally {await context.close()}
    }
  } finally {rmSync(dir,{recursive:true,force:true})}
  console.log('PASS',engine,'browser process restart');
})().catch(e=>{console.error(e);process.exitCode=1});
