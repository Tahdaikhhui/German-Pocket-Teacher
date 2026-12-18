// Run outside the checkout with the site on port 8321. No saved learner data.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {chromium} = require("playwright");
const root = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";

async function inspect(browser, topic) {
  const page = await browser.newPage();
  await page.goto(root + (topic ? "review/" : "practice/"));
  await page.waitForSelector(topic ? "#atlasReveal" : "#reveal");
  const report = JSON.parse(await page.evaluate(async ({root,topic}) => {
    const {data} = await import(root+"js/core.js");
    const {wordPool,german} = await import(root+"js/card-pool.js?v=1");
    const {hasOnSiteClip} = await import(root+"js/voice-v182.js");
    const {resolveAudio} = await import(root+"js/study-audio.js");
    const {nativeWords} = await import(root+"js/native-word-index.js");
    const {pack} = await import(root+"js/card-resources.js?v=1");
    if (!pack) throw Error("Compact deck failed to load");
    const rows = [], prompts = [], ids = new Map(), counts = {};
    function check(id,area,item) {
      const stat = counts[area] ??= {rows:0,de:0,en:0};
      stat.rows++;
      const pair = [id,area];
      for (const lang of ["de","en"]) {
        const text = lang === "de" ? german(item) : item.en;
        if (!text) throw Error("Empty prompt "+id);
        if (lang === "de" && text !== item.de.replace(/ …$/u,"") && text !== item.de)
          throw Error("Unexpected display/audio mismatch "+id);
        const key = lang+"\n"+text;
        if (!ids.has(key)) {
          const native = lang==="de" && Object.hasOwn(nativeWords,text) && nativeWords[text];
          const cue = slow => native?.file && !native.external
            ? [["../native-examples/"+native.file,0,null,slow]]
            : resolveAudio(text,lang,slow);
          const normal = cue(false), slow = cue(true);
          if (!!normal !== hasOnSiteClip(text,lang) || !!normal !== !!slow)
            throw Error("Availability disagrees with selected cue "+text);
          ids.set(key,prompts.length);
          prompts.push({text,lang,normal,slow});
        }
        const n = ids.get(key);
        if (prompts[n].normal) stat[lang]++;
        pair.push(n);
      }
      rows.push(pair);
    }
    if (topic) {
      for (const d of pack.domains) {
        for (const s of d.sentences) check("s:"+s.id,"sentence",s);
        d.glossary.forEach((x,i)=>check("v:"+d.id+":"+i,"glossary",x));
      }
    } else {
      const books = await Promise.all(["lexicon.v2","reference.v2","lessons.v2"].map(data));
      for (const x of wordPool(...books).entries) {
        check(x.id,"word deck",x);
        if (x.example) check(x.id,"usage",x.example);
      }
    }
    return JSON.stringify({counts,rows,prompts});
  },{root,topic}));
  await page.close();
  console.table(report.counts);
  return report;
}

(async()=>{
  const b = await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    const topic = await inspect(b,true), words = await inspect(b,false);
    fs.writeFileSync("card-audio.json",JSON.stringify({topic,words}));
    assert.equal(topic.rows.length,18360);
    assert.equal(new Set(topic.rows.map(([id])=>id)).size,18360);
    for (const group of [topic,words]) {
      const missing = group.prompts.filter(x=>!x.normal);
      assert.equal(missing.length,0,"Missing prompts "+JSON.stringify(missing.slice(0,3)));
    }
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
