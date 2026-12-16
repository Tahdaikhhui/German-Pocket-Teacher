// Dispatch real taps in emulation. Verify playback progress, not speaker quality.
const {chromium,webkit,devices}=require('playwright');
const engine=process.env.ENGINE||'chromium';
const base='http://127.0.0.1:8321/German-Pocket-Teacher/';
const tasks=[];
for (const {id} of require('../data/foundation-v16.json').units)
 tasks.push([id,'pre-a1/?unit='+id,'#fzListen .fz-audio-panel [data-fz-pace="normal"]','#fzListen .fz-audio-panel [data-fz-pace="slow"]']);
for(const {id} of require('../data/catalog.v2.json').units)
 tasks.push([id,'lessons/'+id+'/','#read [data-speech-pace="normal"]','#read [data-speech-pace="slow"]']);
for(const {id,level} of require('../data/listening-v10.json').items)
 tasks.push([id,'listening/?level='+level+'&item='+id,'[data-play="'+id+'"]','[data-slow="'+id+'"]']);
(async()=>{
 const b=await {chromium,webkit}[engine].launch({executablePath:process.env.CHROME_PATH});
 try{
  const errors=[],results=[];
  await Promise.all(Array.from({length:engine==='webkit'?2:3},async(_,i)=>{
   const device=engine==='webkit'?(i?'iPad Pro 11':'iPhone 13'):'Pixel 7';
   if(!devices[device])throw Error(device);
   const p=await b.newPage({...devices[device],reducedMotion:'reduce'});
   p.setDefaultTimeout(7500);
   p.on('pageerror',e=>errors.push(e.message));
   while(tasks.length){
    const [id,url,normal,slow]=tasks.shift();
    try{
     await p.goto(base+url);
     for(const sel of [normal,slow]){
      await p.locator(sel).first().tap();
      await p.waitForFunction(async()=>{
       const audio=await import('/German-Pocket-Teacher/js/study-audio.js');
       const position=audio.position();
       return position?.time>.035&&!position.paused;
      });
      await p.evaluate(async()=>{(await import('/German-Pocket-Teacher/js/study-audio.js')).stopStudyAudio()});
     }
     if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('overflow');
     results.push(id);
     if(!(results.length%25))console.log(engine,results.length);
    }catch(e){errors.push([id,e.message.slice(0,170)]);if(errors.length>4)break}
   }
  }));
  console.log(engine,results.length,'pages at Normal and Slow',JSON.stringify(errors));
  if(errors.length||tasks.length)process.exitCode=1;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
