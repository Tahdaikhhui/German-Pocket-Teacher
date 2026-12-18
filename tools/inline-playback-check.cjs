// Real browser output, including a bad response and a retry on the same card.
const assert = require("node:assert/strict");
const engine = process.env.ENGINE || "chromium";
const root = process.env.SITE_ROOT || "http://127.0.0.1:8321/German-Pocket-Teacher/";
(async () => {
  const browser = await require("playwright")[engine].launch(
    engine === "chromium" ? {executablePath:process.env.CHROME_PATH} : {}
  );
  try {
    for (const width of [360,1280]) {
      const p = await browser.newPage({viewport:{width,height:850},hasTouch:width<600});
      p.setDefaultTimeout(20000);
      const failures = [];
      p.on("pageerror",e=>failures.push(String(e)));
      p.on("popup",()=>failures.push("popup"));
      p.on("dialog",d=>{failures.push(d.type());void d.dismiss()});
      await p.addInitScript(()=>{
        window.opened = [];
        window.events = [];
        document.addEventListener("studyplay",e=>events.push(e.detail.status));
        const audit = () => {
          const panel = document.querySelectorAll('#settings, .player, #status, [role="dialog"], dialog, [popover]');
          for (const node of panel)
            if (node.getClientRects().length && node.textContent.trim()) opened.push(node.id || node.className);
        };
        new MutationObserver(audit).observe(document,{childList:true,subtree:true,attributes:true});
      });
      const click = locator=>width<600 ? locator.tap() : locator.click();
      const wait = state=>p.waitForFunction(s=>events.at(-1)===s,state);
      const quiet = async()=>{
        assert.deepEqual(await p.evaluate(()=>[...new Set(opened)]),[]);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        assert.deepEqual(failures,[]);
      };
      await p.goto(root+"practice/?card=lx-3ebffbd01c22");
      const sound = p.locator('.fc-front [data-fc-audio="die Halsschmerzen"]');
      await sound.first().waitFor();
      const request = "**/study-corrections-de-*.mp3";
      await p.route(request,r=>r.fulfill({status:503,body:"Test outage"}));
      await click(sound.first());
      await wait("error");
      assert.match(await p.innerText("#fc-warning"),/retry/i);
      await quiet();
      await p.unroute(request);
      // Simulate a decoder that accepts an incomplete download. The selected
      // cue contains most of its speech but its last 80 ms are absent.
      await p.evaluate(async root=>{
        const {resolveAudio} = await import(root+"js/study-audio.js");
        const [[,start,len]] = resolveAudio("die Halsschmerzen");
        const proto = (window.AudioContext || window.webkitAudioContext).prototype;
        const decode = proto.decodeAudioData;
        proto.decodeAudioData = async function(bytes) {
          proto.decodeAudioData = decode;
          const real = await decode.call(this,bytes);
          const cut = this.createBuffer(1, Math.floor((start+len-.08)*real.sampleRate), real.sampleRate);
          cut.copyToChannel(real.getChannelData(0).subarray(0,cut.length),0);
          return cut;
        };
        events.length = 0;
      },root);
      await click(sound.first());
      await wait("error");
      assert.deepEqual(await p.evaluate(()=>events.includes("playing")),false);
      await quiet();
      await click(sound.first());
      await wait("playing");
      await click(p.locator("#reveal"));
      await wait("done");
      assert.equal(await p.innerText("#fc-warning"),"");
      await quiet();
      await click(sound.last());
      await wait("playing");
      await p.keyboard.press("Escape");
      await wait("stopped");
      await quiet();
      await p.goto(root+"pre-a1/?lab=alphabet");
      await p.route("**/*.mp3",r=>r.fulfill({contentType:"audio/mpeg",body:"broken"}));
      await click(p.locator('[data-fz-voice="@letter/A"]').first());
      await wait("error");
      assert.equal(await p.locator(".playback-error").count(),1);
      await quiet();
      await p.close();
      console.log("PASS",engine,width,"inline errors, retry, completion after reveal, Escape and no dialogs");
    }
  } finally { await browser.close() }
})().catch(e=>{ console.error(e);process.exitCode=1 });
