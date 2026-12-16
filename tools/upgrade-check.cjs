// Check the same origin across two source trees. Usage: supply BASELINE_SITE
// pointing at the old checkout. The server on 8321 must serve the candidate.
const {chromium,firefox,webkit}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const root='http://127.0.0.1:8321/German-Pocket-Teacher/';
const engine=process.env.ENGINE||'chromium';
const old=path.resolve(process.env.BASELINE_SITE);
(async()=>{
 const b=await {chromium,firefox,webkit}[engine].launch({executablePath:process.env.CHROME_PATH});
 try{
  const c=await b.newContext(),p=await c.newPage();
  let baseline=true;
  await p.route(root+'**',async r=>{
   if(!baseline)return r.continue();
   const rel=new URL(r.request().url()).pathname.slice('/German-Pocket-Teacher/'.length);
   const file=path.join(old,rel,rel.endsWith('/')||!rel?'index.html':'');
   if(!file.startsWith(old+path.sep)||!fs.existsSync(file))return r.abort();
   await r.fulfill({path:file});
  });
  const a='certification/mock/?level=A1&test=50',k='pocket2:certification:a1-50:v19';
  const d='certification/advanced/session/?level=B2&set=4&module=writing',j='pocket2:certification:advanced:B2:4:writing';
  const read=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  p.setDefaultTimeout(12000);
  await p.goto(root+a);await p.click('#cpBegin');await p.waitForSelector('#cpClock');
  await p.locator('[data-answer]').first().check();await p.click('[data-step="2"]');
  await p.fill('#draft-0','Die Wohnung ist ruhig.');
  const first=await read(p,k);
  await p.goto(root+d);await p.click('#advStart');await p.fill('#advDraft','Ein guter Anfang.');
  const second=await read(p,j);
  await p.evaluate(()=>{
   localStorage.setItem('pocket2:lesson:A1-01','true');
   localStorage.setItem('pocket2:draft:A1-01','"Meine Familie"');
   localStorage.setItem('pocket2:slow','true');
  });
  for(baseline of [false,true,false]){
   await p.goto(root+a);await p.waitForSelector('#draft-0');
   assert.equal(await p.inputValue('#draft-0'),first.writing[0]);
   const v=await read(p,k);
   assert.equal(v.deadline,first.deadline);assert.deepEqual(v.answers,first.answers);
   await p.goto(root+d);await p.waitForSelector('#advDraft');
   assert.equal(await p.inputValue('#advDraft'),second.draft);
   assert.equal((await read(p,j)).deadline,second.deadline);
  }
  await p.goto(root+'resources/');
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
  const file=await download.path(),backup=JSON.parse(fs.readFileSync(file));
  assert.equal(backup.storage[k].deadline,first.deadline);
  assert.equal(backup.storage[j].draft,second.draft);
  const fresh=await b.newPage();
  await fresh.goto(root+'resources/');await fresh.waitForSelector('#export');
  await fresh.evaluate(()=>localStorage.setItem('pocket2:draft:A1-01','"Newer"'));
  await fresh.setInputFiles('#restore',{name:'progress.json',mimeType:'application/json',buffer:fs.readFileSync(file)});
  await fresh.waitForFunction(()=>document.querySelector('#backupState').textContent.includes('added'));
  assert.equal(await read(fresh,'pocket2:draft:A1-01'),'Newer');
  assert.equal(await read(fresh,'pocket2:lesson:A1-01'),true);
  assert.equal(await read(fresh,'pocket2:slow'),true);
  assert.deepEqual(await read(fresh,k),backup.storage[k]);
  assert.deepEqual(await read(fresh,j),backup.storage[j]);
  await fresh.goto(root+a);await fresh.waitForSelector('#cpClock');
  assert.equal(await fresh.inputValue('#draft-0'),first.writing[0]);
  console.log('PASS',engine,'upgrade, rollback, re-upgrade, export, import, retained newer work, deadlines, drafts and answers');
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
