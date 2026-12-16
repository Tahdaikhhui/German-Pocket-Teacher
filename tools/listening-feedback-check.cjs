// Use a local server and disposable browser context. The first two papers
// exercise timed submission. Others use a simulated completed local attempt.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const engine = process.env.ENGINE || 'chromium';
const base = 'http://127.0.0.1:8321/German-Pocket-Teacher/certification/mock/';
const file = id => JSON.parse(readFileSync(__dirname + '/../data/exams/'+ id + '.json'));
(async () => {
  const browser = await require('playwright')[engine].launch({
    executablePath:engine==='chromium' ? process.env.CHROME_PATH : undefined
  });
  const issues = [];
  let papers = 0, items = 0, tracks = 0;
  try {
    const p = await browser.newPage({viewport:{width:360,height:780}});
    p.setDefaultTimeout(12000);
    p.on('pageerror', e => issues.push(e.message));
    p.on('dialog', d => d.accept());
    await p.addInitScript(() => {
      const params = new URLSearchParams(location.search);
      const level = params.get('level'), test = Number(params.get('test'));
      if (!level || test === 50) return;
      const id = level.toLowerCase() + '-' + test;
      const startedAt = Date.now()-60000;
      localStorage.setItem('pocket2:certification:'+id+':v19', JSON.stringify({
        version:1, id, audioMode:'bundled', status:'submitted', startedAt,
        deadline:startedAt+(level==='A2'?105:80)*60000, endedAt:Date.now(),
        answers:{}, writing:['',''], flags:[]
      }));
    });
    for (let test=50; test>=1; test--) {
      for (const level of ['A1','A2']) {
        const id = level.toLowerCase()+'-'+test;
        const paper = file(id);
        await p.goto(base+'?level='+level+'&test='+test,{waitUntil:'domcontentloaded'});
        if (test===50) {
          await p.click('#cpBegin');
          await p.waitForSelector('#cpClock');
          assert.equal(await p.locator('[data-independent-texts]').count(),1);
          await p.click('[data-step="1"]');
          assert.equal(await p.locator('[data-listening-clue],[data-review-track],.cp-key').count(),0);
          assert(!((await p.locator('#cpApp').textContent()).includes(paper.hoer_tracks[0].s)));
          await p.click('.cp-toolbar a');
          await p.context().setOffline(true);
          await p.click('#cpSubmit');
        }
        await p.waitForSelector('#cpRetry');
        const actual = await p.locator('[data-listening-clue]').evaluateAll(nodes =>
          nodes.map(node=>({
            text:node.querySelector('[lang=de]').textContent,
            evidence:node.querySelector('strong').textContent,
            tip:node.querySelector('[lang=en]').textContent
          })));
        let i = 0;
        for (const t of paper.hoer_tracks) {
          for (const evidence of t.evidence) {
            const result = actual[i++];
            assert(result && t.s.includes(result.text),id+' sentence '+i);
            assert.equal(result.evidence,evidence,id+' evidence '+i);
            assert(result.tip.trim().length>=35,id+' missing explanation '+i);
            items++;
          }
          tracks++;
        }
        assert.equal(i,actual.length,id+' unexpected extra clue');
        await p.evaluate(()=>document.querySelectorAll('#cpApp details').forEach(el=>el.open=true));
        assert(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),id+' overflow');
        if(test===50) {
          await p.context().setOffline(false);
          await p.reload();
          await p.waitForSelector('#cpRetry');
          assert.equal(await p.locator('[data-listening-clue]').count(),i);
        }
        papers++;
      }
    }
    const stale = await p.evaluate(async()=>{
      const {listeningFeedback} = await import('./listening-feedback.js');
      return [listeningFeedback('Welche Buslinie?','Das ist neu.','neu'),
        listeningFeedback('Who?','Linie vier','vier'),
        listeningFeedback('Welche Buslinie?','Linie vier','drei')];
    });
    assert.deepEqual(stale,[null,null,null]);
    assert.deepEqual(issues,[]);
    assert.deepEqual([papers,tracks,items],[100,350,1750]);
    console.log('PASS',engine,papers,'papers,',tracks,'tracks,',items,'review explanations with exact source sentences and evidence at 360 px');
    console.log('PASS',engine,'A1 and A2 Mock 50 hidden clues during timed test, offline submit, reload and stale-clue guards');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
