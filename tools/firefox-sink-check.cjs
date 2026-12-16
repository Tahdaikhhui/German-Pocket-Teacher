// Run with a disposable, quiet PulseAudio sink as default. No microphone input.
// Capture sample peaks from the sink monitor, never store raw audio.
const {spawn,execFileSync} = require('node:child_process');
const assert=require('node:assert/strict');
const {firefox}=require('playwright');
(async()=>{
  const sink=process.env.ACADEMY_TEST_SINK;
  assert(sink && /^[a-zA-Z0-9_-]+$/.test(sink),'Specify ACADEMY_TEST_SINK');
  const info=execFileSync('pactl',['list','short','sinks'],{encoding:'utf8'});
  assert(info.split('\n').some(l=>l.split('\t')[1]===sink&&l.includes('null-sink')),'Require a test null sink');
  const b=await firefox.launch();
  const rec=spawn('parec',['-d',sink+'.monitor','--raw','--format=s16le','--rate=16000','--channels=1','--latency-msec=30']);
  let peak=0,signal=0,samples=0;
  rec.stdout.on('data',buf=>{
    for(let i=0;i+1<buf.length;i+=2){
      const v=Math.abs(buf.readInt16LE(i));
      if(v>320)signal++;
      peak=Math.max(peak,v);samples++;
    }
  });
  try {
    const p=await b.newPage();
    await p.goto('http://127.0.0.1:8321/German-Pocket-Teacher/pre-a1/?lab=alphabet');
    await p.waitForSelector('[data-fz-voice]');
    await p.waitForTimeout(1400);
    const quiet=signal;
    assert(samples>1000&&quiet===0,'Need silence before playback');
    for(const letter of 'ABCIÄÜ'){
      for(const speed of ['normal','slow']){
        const btn=p.locator('[data-fz-voice="@letter/'+letter+'"]'+(speed==='slow'?'[data-fz-pace=slow]':':not([data-fz-pace=slow])')).first();
        peak=signal=samples=0;
        await btn.click({timeout:6000});
        await p.waitForTimeout(1750);
        console.log(letter,speed,'peak',peak,'nonquiet samples',signal);
        assert(signal>200&&peak>1500,'No output on virtual speaker');
      }
    }
    await p.goto('http://127.0.0.1:8321/German-Pocket-Teacher/listening/?level=A1&coach=1');
    await p.waitForSelector('[data-normal]');
    await p.waitForTimeout(650);
    for(const speed of ['normal','slow']){
      peak=signal=samples=0;
      await p.click('[data-'+speed+']');
      await p.waitForFunction(()=>document.querySelector('.lc-time progress')?.value>1.5);
      console.log('Coach A1',speed,'peak',peak,'nonquiet samples',signal);
      assert(signal>1000&&peak>1500,'No Coach output on virtual speaker');
      await p.click('[data-stop]');
      await p.waitForTimeout(450);
    }
  } finally { rec.kill(); await b.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
