// Generate the priority sheet outside the checkout before running this test.
// No server, learner profile or reviewer identity is used.
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
const engine=process.env.ENGINE||"chromium";
const folder=process.env.AUDIO_AUDIT || ".";
(async()=>{
  const b=await require("playwright")[engine].launch({
    executablePath:engine==="chromium"?process.env.CHROME_PATH:undefined
  });
  try {
    const p=await b.newPage({viewport:{width:390,height:820}}), errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push("Unexpected network request")});
    p.setDefaultTimeout(15000);
    // WebKit also blocks file: navigation in its simulated offline mode.
    // Block HTTP(S) at the context boundary and assert zero network attempts.
    await p.context().route(/^https?:/,route=>route.abort());
    if (engine!=="webkit") await p.context().setOffline(true);
    await p.goto(pathToFileURL(resolve(folder,"Priority-listening.html")).href);
    assert.ok(await p.isHidden("#script"));
    assert.match(await p.innerText("#count"),/^1 \/ \d+$/);
    for (const group of ["studio","paper50","exam"]) {
      await p.selectOption("#filter",group);
      assert.ok(await p.isHidden("#script"));
      for(const selector of ["#play","#slow"]){
        await p.click(selector);
        await p.waitForFunction(()=>/^(Playing|Cannot)/.test(document.querySelector("#msg").textContent));
        assert.match(await p.innerText("#msg"),/^Playing/);
        await p.click("#stop");
      }
    }
    await p.click("#reveal");
    await p.fill("#who","QA-test");
    await p.fill("#note","Test record only");
    await p.selectOption("#choice","Check with another listener");
    await p.click("#save");
    const [file]=await Promise.all([p.waitForEvent("download"),p.click("#export")]);
    const buffer=readFileSync(await file.path());
    const [row]=JSON.parse(buffer);
    assert.ok(row.route && row.slowSha256 && row.sha256);
    await p.reload();
    await p.setInputFiles("#import",{name:"review.json",mimeType:"application/json",buffer});
    await p.waitForFunction(()=>document.querySelector("#result").textContent.includes("1 decision added"));
    await p.setInputFiles("#import",{name:"stale.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify([{...row,sha256:"old"}]))});
    await p.waitForFunction(()=>document.querySelector("#result").textContent.includes("Nothing was changed"));
    assert.equal(await p.innerText("#total"),"1 decision");
    if (engine==="chromium") {
      const check=await p.evaluate(async()=>{
        let count=0;
        for(const digest of new Set(data.flatMap(r=>r[13].map(c=>c[3])))){
          const raw=Uint8Array.from(atob(document.getElementById("src-"+digest).textContent),c=>c.charCodeAt(0));
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)),x=>x.toString(16).padStart(2,"0")).join("");
          if(hash!==digest)throw Error("Unexpected fingerprint");
          const ctx=new OfflineAudioContext(1,1,44100);
          const buf=await ctx.decodeAudioData(raw.buffer);
          for(const r of data)for(const [,offset,length,sha,slow] of r[13]){
            if(sha!==digest)continue;
            const samples=extract(buf,offset,length,slow);
            if(!samples.some(v=>Math.abs(v)>.005))throw Error("Silent clip "+r[10]);
            count++;
          }
        }
        return [count,data.length*2];
      });
      assert.equal(check[0],check[1]);
      console.log("PASS",check[0],"processed audio segments");
    }
    await p.goto(pathToFileURL(resolve(folder,"Listen-and-review.html")).href);
    assert.ok(await p.isHidden("#slow"));
    assert.ok(await p.isVisible("#play"));
    assert.deepEqual(errors,[]);
    console.log("PASS",engine,"offline audio, blind review, export, validated import and full register");
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
