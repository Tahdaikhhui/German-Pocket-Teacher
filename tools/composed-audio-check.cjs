// Check the final buffer at the output of the study DSP, then let playback end.
const {strict:assert} = require("node:assert");
const root = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const engine = process.env.ENGINE || "chromium";
(async()=>{
  const b = await require("playwright")[engine].launch(
    engine==="chromium" ? {executablePath:process.env.CHROME_PATH} : {}
  );
  try {
    const p = await b.newPage({viewport:{width:390,height:844},hasTouch:true});
    p.setDefaultTimeout(25000);
    const errors = [];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("dialog",d=>{errors.push(d.type());void d.dismiss()});
    p.on("popup",()=>errors.push("popup"));
    await p.addInitScript(()=>{
      window.plays = [];
      window.phases = [];
      document.addEventListener("studyplay",e=>phases.push(e.detail.status));
      const original = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        const audio = this.buffer, hz = audio.sampleRate;
        const x = audio.getChannelData(0);
        // Look for activity on both sides of a gap between utterances.
        let previous = -1, gap = 0, active = 0, peak = 0;
        for (let i=0;i<x.length;i++){
          peak = Math.max(peak,Math.abs(x[i]));
          if (Math.abs(x[i]) < .02) continue;
          if (previous !== -1) gap = Math.max(gap,(i-previous)/hz);
          previous = i;
          active++;
        }
        plays.push({seconds:audio.duration,gap,active,peak});
        return original.apply(this,args);
      };
    });
    for (const [suffix,text] of [
      ["01","During a conversation I hear: “Hello, my name is Mila.”"],
      ["02","Hello, my name is Mila. I now live in Berlin."],
    ]) {
      const id = encodeURIComponent("s:a1-introductions-01-01-v14-"+suffix);
      await p.goto(root+"review/?task=reverse&card="+id);
      const buttons = p.locator('.fc-front [data-fc-audio][data-lang="en"]');
      await buttons.first().waitFor();
      assert.equal(await buttons.first().getAttribute("data-fc-audio"),text);
      for (const slow of [false,true]) {
        await p.evaluate(()=>phases.length=0);
        await buttons.nth(Number(slow)).tap();
        await p.waitForFunction(()=>phases.includes("playing"));
        if (!slow) await p.tap("#atlasReveal");
        assert(await p.isHidden(".player"));
        assert(await p.isHidden('#settings'));
        await p.waitForFunction(()=>phases.at(-1)==="done");
        assert(await p.isHidden("#status"));
        const phases = await p.evaluate(()=>window.phases);
        assert.deepEqual(phases.slice(phases.indexOf("loading")),["loading","playing","done"]);
      }
      const plays = await p.evaluate(()=>window.plays);
      assert.equal(plays.length,2);
      for (const play of plays) {
        assert(play.gap > .30 && play.active>3000 && play.peak<=.89,JSON.stringify(play));
      }
      assert(plays[1].seconds>plays[0].seconds*1.10,JSON.stringify(plays));
      console.log("PASS",engine,text,plays.map(x=>x.seconds));
    }
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
