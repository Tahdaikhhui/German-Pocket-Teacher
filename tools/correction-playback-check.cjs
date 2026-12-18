// Decode every revised cue in a browser, then check the final Normal and Slow
// samples. No microphone, user profile, or external speech service is involved.
const assert = require("node:assert/strict");
const scripts = require("./pronunciation-fixes.json");
const root = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
const engine = process.env.ENGINE || "chromium";

(async () => {
  const browser = await require("playwright")[engine].launch(
    engine === "chromium" ? {executablePath:process.env.CHROME_PATH} : {}
  );
  try {
    const page = await browser.newPage();
    await page.goto(root+"library/");
    const report = await page.evaluate(async ({root, scripts}) => {
      const {resolveAudio} = await import(root+"js/study-audio.js");
      const {extract} = await import(root+"js/speech-dsp.js");
      const groups = new Map(), keys = new Set();
      for (const {text,language} of scripts) {
        const key = language+"\n"+text;
        if (keys.has(key)) throw Error("Duplicate script "+key);
        keys.add(key);
        const normal = resolveAudio(text,language);
        const slow = resolveAudio(text,language,true);
        if (normal?.length!==1 || slow?.length!==1) throw Error(key);
        const [[file,at,length,stretch]] = normal;
        if (stretch || !file.startsWith("study-corrections-"+language+"-") ||
            JSON.stringify(slow[0])!==JSON.stringify([file,at,length,true]))
          throw Error("Incorrect selection "+key);
        if (!groups.has(file)) groups.set(file,[]);
        groups.get(file).push({text,language,at,length});
      }
      const context = new OfflineAudioContext(1,1,44100);
      let count=0, maxPeak=0, minRatio=Infinity;
      const maxRate=[0,0], minActivity=[Infinity,Infinity];
      // Match the native manifest's 20 ms RMS detector after all playback
      // processing. Include internal pauses, exclude quiet margins.
      function activeSeconds(samples,rate) {
        const frame=Math.round(.02*rate);
        let start=-1, end=0;
        for (let i=0;i<samples.length;i+=frame) {
          let power=0;
          const stop=Math.min(samples.length,i+frame);
          for(let j=i;j<stop;j++) power+=samples[j]*samples[j];
          if (power/frame>1e-5) {
            if(start<0) start=i;
            end=stop;
          }
        }
        return start<0 ? 0 : (end-start)/rate;
      }
      for (const [file, entries] of groups) {
        const r = await fetch(root+"assets/study-audio/"+file);
        if (r.status!==200) throw Error(file);
        const buffer = await context.decodeAudioData(await r.arrayBuffer());
        for (const entry of entries) {
          const outputs = [false,true].map(slow=>
            extract(buffer,entry.at,entry.length,slow,entry));
          const words = entry.text.match(/[\p{L}\d]+(?:[’'][\p{L}\d]+)*/gu)?.length||0;
          for (const [i,x] of outputs.entries()) {
            const seconds=activeSeconds(x,buffer.sampleRate);
            minActivity[i]=Math.min(minActivity[i],seconds);
            if (words>=4) maxRate[i]=Math.max(maxRate[i],words/seconds);
            if(seconds<.28 || (words>=4 && words/seconds>4.2))
              throw Error("Review output pace "+entry.text+" at "+seconds+"s");
            let peak=0;
            for (const sample of x) peak=Math.max(peak,Math.abs(sample));
            if (!(peak>.002 && peak<.89) || x[0]!==0 || x[x.length-1]!==0)
              throw Error("Output level or edge "+entry.text);
            maxPeak=Math.max(maxPeak,peak);
          }
          minRatio=Math.min(minRatio,outputs[1].length/outputs[0].length);
          count++;
        }
      }
      return {count,files:groups.size,maxPeak,minRatio,maxRate,minActivity};
    },{root,scripts});
    assert.equal(report.count,scripts.length);
    assert(report.minRatio>1.1);
    console.log("PASS",engine,"revised speech at both speeds",report);
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
