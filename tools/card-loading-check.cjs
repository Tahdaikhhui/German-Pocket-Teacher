// Compare both speed paths and curriculum sources in disposable profiles.
// Serve German-Pocket-Teacher from its parent directory on port 8321.
const assert=require("node:assert/strict");
const engine=process.env.ENGINE||"chromium";
const root=process.env.SITE_ROOT||"http://127.0.0.1:8321/German-Pocket-Teacher/";
const errors=[];
const open=async (b,topic)=>{
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
  p.setDefaultTimeout(24000);
  p.on("pageerror",e=>errors.push(e.message));
  const url=root+(topic?"review/":"practice/");
  const button=topic?"#atlasReveal":"#reveal";
  return {p,url,button};
};
const unavailable=route=>route.fulfill({status:503,contentType:"text/plain",body:"Test outage"});

async function snapshot(b,topic,legacy){
  const {p,url,button}=await open(b,topic);
  const requests=[];
  p.on("request",req=>requests.push(new URL(req.url()).pathname.split("/").pop()));
  if(legacy)await p.route(/\/(word-cues|topic-cards)-v1\.json\.gz/,unavailable);
  await p.goto(url);await p.waitForSelector(button);
  const packFile=topic?"topic-cards-v1.json.gz":"word-cues-v1.json.gz";
  assert(requests.includes(packFile));
  if(!legacy){
    for(const file of ["speech-map.json.gz","usage31.json.gz","domains-v14.json.gz","sound-domain.js",
      "sound-gym.js","sound-pattern.js","neural-audio-index.js","study-audio-index.js"]){
      assert(!requests.includes(file),"Redundant request "+file);
    }
  }else{
    assert(requests.includes("speech-map.json.gz"));
    if(topic)assert(requests.includes("domains-v14.json.gz"));
  }
  // Hash within the browser to compare all IDs, strings, recording names,
  // offsets, durations and speed flags without transferring tens of MB.
  const report=await p.evaluate(async({root,topic})=>{
    const [core,audio,voice,resources]=await Promise.all([
      import(root+"js/core.js"),import(root+"js/study-audio.js"),
      import(root+"js/voice-v182.js"),import(root+"js/card-resources.js?v=1")
    ]);
    const rows=[];
    if(topic){
      const {domains}=resources.pack||await core.data("domains-v14");
      for(const d of domains){
        d.sentences.forEach(s=>rows.push(["s:"+s.id,d.level,d.id,d.title,s.de,s.en]));
        d.glossary.forEach((s,i)=>rows.push(["v:"+d.id+":"+i,d.level,d.id,d.title,s.de,s.en]));
      }
    }else{
      const [lex,ref,lessons]=await Promise.all(["lexicon.v2","reference.v2","lessons.v2"].map(core.data));
      const {wordPool}=await import(root+"js/card-pool.js?v=1");
      for(const x of wordPool(lex,ref,lessons).entries){
        rows.push([x.id,x.level,x.kind,x.topic,x.audioText||x.de,x.en]);
        if(x.example?.de)rows.push([x.id,x.level,"example",x.topic,x.example.de,x.example.en]);
      }
    }
    const counts={rows:rows.length,de:0,en:0};
    function cues(text,lang){
      if(!text)return null;
      const available=voice.hasOnSiteClip(text,lang);
      if(available)counts[lang]++;
      return [available,audio.resolveAudio(text,lang),audio.resolveAudio(text,lang,true)];
    }
    const data=rows.map(r=>[...r,cues(r[4],"de"),cues(r[5],"en")]);
    const bytes=new TextEncoder().encode(JSON.stringify(data));
    const hash=await crypto.subtle.digest("SHA-256",bytes);
    return {compact:!!resources.pack,counts,digest:[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,"0")).join("")};
  },{root,topic});
  assert.equal(report.compact,!legacy);
  if(topic)assert.equal(report.counts.rows,18360);
  else assert(report.counts.rows>=3217);
  await p.click(button);
  const sound=topic?".fc-back [data-fc-audio]":".fc-front [data-fc-audio]";
  // A short word can start and finish between two browser automation polls.
  // Capture the player state at the event, and require playback to finish.
  await p.evaluate(()=>{
    window.cardPlayback=[];
    document.addEventListener("studyplay",({detail:{status,text}})=>{
      const player=document.querySelector(".player");
      window.cardPlayback.push({status,text,phase:player?.dataset.phase,hidden:!player?.getClientRects().length});
    });
  });
  await p.locator(sound).first().click();
  await p.waitForFunction(()=>window.cardPlayback.some(e=>["done","error","unavailable"].includes(e.status)));
  const events=await p.evaluate(()=>window.cardPlayback);
  assert(events.some(e=>e.status==="playing"&&e.phase==="playing"&&e.hidden===true),JSON.stringify(events));
  assert.equal(events.at(-1).status,"done",JSON.stringify(events));
  await p.close();
  return report;
}

async function parallelDownload(b,topic) {
  const {p,url,button}=await open(b,topic);
  const path="**/audio-"+(topic?"topics":"words")+"-v1.json.gz";
  let release,requests=0;
  const gate=new Promise(resolve=>{release=resolve});
  await p.route(/\/(word-cues|topic-cards)-v1\.json\.gz/,async route=>{
    await gate;
    await route.continue();
  });
  await p.route(path,route=>{requests++;return route.continue()});
  const requested=p.waitForRequest(path);
  try{
    await p.goto(url,{waitUntil:"commit"});
    await requested;
  }finally{release()}
  await p.waitForSelector(button);
  assert.equal(requests,1,"The initial deck and player should share a single speech index");
  await p.close();
}

async function supplementalRetry(b,topic) {
  const {p,url,button}=await open(b,topic);
  const name=topic?"topics":"words";
  const prompt=topic?"occupation":"My name is Alex.";
  const path="**/audio-"+name+"-v1.json.gz";
  const available=()=>p.evaluate(async({root,prompt})=>{
    const {resolveAudio}=await import(root+"js/study-audio.js");
    return [false,true].every(slow=>!!resolveAudio(prompt,"en",slow));
  },{root,prompt});
  let hits=0;
  await p.route(path,route=>++hits===1?unavailable(route):route.continue());
  await p.goto(url);await p.waitForSelector(button);
  assert.equal(hits,2);
  assert(await available());
  await p.click(button);await p.click("#got");
  await p.unrouteAll();
  hits=0;
  await p.route(path,route=>{hits++;return unavailable(route)});
  await p.reload();await p.waitForSelector(button);
  assert.equal(hits,2);
  assert(!(await available()));
  assert.match(await p.innerText("#fc-position"),/2 \//);
  await p.unrouteAll();await p.reload();await p.waitForSelector(button);
  assert(await available());
  assert.match(await p.innerText("#fc-position"),/2 \//);
  await p.close();
}

async function retry(b,topic) {
  const {p,url,button}=await open(b,topic);
  let outages=0,retries=0;
  await p.route(/\/js\/card-pool\.js\?/,route=>{
    if(new URL(route.request().url()).searchParams.has("retry")){
      retries++;return route.continue();
    }
    outages++;return unavailable(route);
  });
  await p.goto(url);await p.waitForSelector(button);
  assert(outages>=1);assert.equal(retries,1);
  await p.click(button);await p.click("#got");
  assert.match(await p.innerText("#fc-position"),/2 \//);
  const key=topic?"atlas:round:v1:topics":"atlas:round:v1:words";
  const state=()=>p.evaluate(key=>JSON.parse(localStorage.getItem("pocket2:"+key)),key);
  const saved=await state();
  assert.deepEqual(saved.results,["good"]);
  await p.unrouteAll();
  await p.route(/\/js\/card-pool\.js\?/,unavailable);
  await p.reload();await p.waitForSelector("#reload");
  assert.deepEqual(await state(),saved);
  await p.unrouteAll();await p.click("#reload");await p.waitForSelector(button);
  assert.deepEqual(await state(),saved);
  assert.match(await p.innerText("#fc-position"),/2 \//);
  await p.close();
}

(async()=>{
  const b=await require("playwright")[engine].launch({executablePath:engine==="chromium"?process.env.CHROME_PATH:undefined});
  try{
    for(const topic of [true,false]){
      const compact=await snapshot(b,topic,false),full=await snapshot(b,topic,true);
      assert.equal(compact.digest,full.digest);
      console.log("PASS",engine,topic?"topics":"words",JSON.stringify(compact.counts),compact.digest,"same cards and cues at both speeds");
      await retry(b,topic);
      await parallelDownload(b,topic);
      await supplementalRetry(b,topic);
      console.log("PASS",engine,topic?"topics":"words","automatic retry after 503 and recovery of existing progress after persistent outage");
    }
    const {p,url,button}=await open(b,true);
    await p.route(/\/js\/app\.js\?/,unavailable);
    const chosen=url+"?level=B2&kind=vocabulary";
    await p.goto(chosen);await p.waitForSelector("#card-retry button");
    await p.unrouteAll();await p.click("#card-retry button");await p.waitForSelector(button);
    assert.equal(p.url(),chosen);assert.equal(await p.innerText(".fc-cap b"),"B2");
    await p.close();assert.deepEqual(errors,[]);
    console.log("PASS",engine,"initial module failure and recovery");
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
