import {bundledSupported,prepareBundled,stopBundled,playBundled} from './bundled-speech.js';
// V19.2: single automatic German female voice, inspired by the Nihongo Now behavior. Voice names are heuristics, not gender/quality metadata.
let generation=0, active=null, pending=null, watchdog=null;
const rejected=v=>/espeak|mbrola|robot|festival|flite|pico|svox|sam\b|compact|legacy/i.test([v.name,v.voiceURI].join(' '));
const male=v=>/\b(male|männlich|conrad|stefan|markus|hans|daniel|martin|ralf|michael|thorsten|yannick|hannes|jonas|klaus|peter|thomas|alexander|microsoft hans)\b/i.test(v.name||'');
const female=v=>/\b(female|weiblich|katja|anna|petra|marlene|vicki|hedda|amala|sandy|gisela|sarah|viktoria|greta|astrid|magdalena|nicole|simone|sabrina|claudia|elke|katrin|helena|klara|julia|ingrid|lena|sonja|steffi)\b/i.test(v.name||'')&&!male(v);
const enhanced=v=>/natural|neural|premium|enhanced|hochwertig|erweitert/i.test(v.name||'');
const validGerman=v=>Boolean(v&&typeof v.voiceURI==='string'&&v.voiceURI&&/^de(?:-|_|$)/i.test(v.lang||'')&&!rejected(v)&&!male(v));
const approvalKey='pocket2:voice-approved-v192';
function approved(v){try{const a=JSON.parse(localStorage.getItem(approvalKey)||'null');return !!a&&a.uri===v.voiceURI&&a.name===v.name&&a.lang===v.lang}catch{return false}}
const eligible=v=>validGerman(v)&&(female(v)||approved(v));
function rawVoices(api=globalThis.speechSynthesis){try{return api?.getVoices?.()||[]}catch{return []}}
function unlabelledVoice(){return rawVoices().filter(v=>validGerman(v)&&!female(v)&&!approved(v)).sort((a,b)=>rank(b)-rank(a))[0]||null}
export const voiceHelpText='A German female device voice is needed. Test an available German voice in the pronunciation panel or enable one in device settings.';
export const letterSpeech=(letter)=>({'A':'Ah','B':'Beh','C':'Zeh','D':'Deh','E':'Eh','F':'Eff','G':'Geh','H':'Ha','I':'I','J':'Jott','K':'Kah','L':'Ell','M':'Emm','N':'Enn','O':'Oh','P':'Peh','Q':'Kuh','R':'Err','S':'Ess','T':'Teh','U':'Uh','V':'Fau','W':'Weh','X':'Iks','Y':'Ypsilon','Z':'Zett','Ä':'Ä','Ö':'Ö','Ü':'Ü','ß':'Eszett'}[letter]||letter);

const prefKey='pocket2:voice-id';
export const getVoicePreference=()=>{try{const p=JSON.parse(localStorage.getItem(prefKey)||'"auto"');return typeof p==='string'?p:'auto'}catch{return 'auto'}};
const getPref=getVoicePreference;
export function setVoicePreference(value){try{localStorage.setItem(prefKey,JSON.stringify(value))}catch{};globalThis.dispatchEvent?.(new Event('gpt-voice-change'))}
export function germanVoices(api=globalThis.speechSynthesis){return rawVoices(api).filter(eligible)}
function rank(v){return (enhanced(v)?100:0)+(/^de[-_]DE$/i.test(v.lang||'')?20:0)+(v.localService?2:0)+(v.default?1:0)}
export function chooseGermanVoice(voices,selected='auto'){
 const allowed=voices.filter(eligible).sort((a,b)=>rank(b)-rank(a));
 // Old selections are retained only if eligible; unavailable choices no longer block the automatic voice.
 return allowed.find(v=>v.voiceURI===selected)||allowed[0]||null;
}
export const audioGeneration=()=>generation;
export function stopGerman(){stopBundled();generation++;active=null;if(pending){pending();pending=null}if(watchdog){clearTimeout(watchdog);watchdog=null}try{const api=globalThis.speechSynthesis;if(api?.speaking||api?.pending)api.cancel();if(api?.paused)api.resume()}catch{}}
export function splitSpeech(text){const src=String(text??'').trim();if(!src)return [];return src.split(/(?<=[!?])\s+|(?<=[\p{L}]\.)\s+(?=[A-ZÄÖÜ])/u).map(x=>x.trim()).filter(Boolean)}
function speakGermanDevice(text,{slow=false,voiceId='auto',previewVoice=null,onStatus=()=>{},onDone=()=>{}}={}){
 const api=globalThis.speechSynthesis;
 stopGerman();
 const parts=splitSpeech(text).filter(Boolean),run=generation;
 if(!parts.length){onStatus('There is no text to play.','error');onDone(false);return false}
 if(!api||!globalThis.SpeechSynthesisUtterance){onStatus('German device speech is unavailable in this browser.','unavailable');onDone(false);return false}
 let i=0,voice=null,settled=false;
 function done(ok,msg,status){if(run!==generation||settled)return;settled=true;clearTimeout(watchdog);watchdog=null;active=null;onStatus(msg,status);onDone(ok)}
 function next(){
  if(run!==generation||settled)return;
  if(i>=parts.length){done(true,'Playback finished.','done');return}
  const u=new SpeechSynthesisUtterance(parts[i++]);active=u;u.lang=voice.lang;u.voice=voice;u.rate=slow?.82:1;u.pitch=1;u.volume=1;
  u.onstart=()=>{if(run===generation&&!settled){clearTimeout(watchdog);watchdog=setTimeout(()=>{if(run===generation&&!settled){done(false,'Voice playback timed out. Tap Listen again.','error');try{api.cancel()}catch{}}},Math.max(20000,parts[i-1].length*220));onStatus('Playing · '+voice.name,'playing')}};
  u.onend=()=>{if(run===generation&&!settled){clearTimeout(watchdog);watchdog=null;next()}};
  u.onerror=()=>done(false,'German voice could not play. Test the voice or reopen the browser.','error');
  watchdog=setTimeout(()=>{if(run===generation&&!settled){done(false,'German voice did not start. Tap Listen again.','error');try{api.cancel()}catch{}}},9000);
  try{api.speak(u)}catch{done(false,'German voice could not start.','error')}
 }
 function start(v){if(run!==generation||settled)return;voice=v;try{globalThis.document?.querySelectorAll('audio').forEach(a=>a.pause())}catch{};onStatus('Starting · '+voice.name,'starting');next()}
 const available=germanVoices(api),chosen=previewVoice&&validGerman(previewVoice)?(rawVoices(api).find(v=>validGerman(v)&&v.voiceURI===previewVoice.voiceURI&&v.name===previewVoice.name&&v.lang===previewVoice.lang)||null):chooseGermanVoice(available,voiceId);
 if(chosen){start(chosen);return true}
 // Some browsers load device voices asynchronously. Never substitute an unlabelled or male voice.
 if(rawVoices(api).some(v=>/^de(?:-|_|$)/i.test(v.lang||''))||!api.addEventListener){done(false,voiceHelpText,'unavailable');return false}
 let poll,timeout;
 const cleanup=()=>{clearInterval(poll);clearTimeout(timeout);api.removeEventListener?.('voiceschanged',ready);if(pending===cleanup)pending=null};
 function ready(){if(run!==generation){cleanup();return}const v=chooseGermanVoice(germanVoices(api),voiceId);if(v){cleanup();start(v)}}
 pending=cleanup;api.addEventListener('voiceschanged',ready);poll=setInterval(ready,150);timeout=setTimeout(()=>{cleanup();done(false,voiceHelpText,'unavailable')},2800);
 onStatus('Loading German female voice…','loading');return true
}
export function speakGerman(text,options={}){
 const {slow=false,voiceId='auto',previewVoice=null,onStatus=()=>{},onDone=()=>{},forceBundled=false}=options;let preferBundled=false;try{preferBundled=JSON.parse(localStorage.getItem('pocket2:audio-bundled')||'false')===true}catch{};
 if(!bundledSupported()||previewVoice)return speakGermanDevice(text,options);
 stopGerman();prepareBundled();
 if(forceBundled||preferBundled||!chooseGermanVoice(germanVoices(),voiceId)){playBundled(text,'de',{slow,onStatus,onDone});return true}
 let requested;
 const ok=speakGermanDevice(text,{...options,onStatus:(msg,state)=>{if(!['error','unavailable'].includes(state))onStatus(msg,state)},onDone:success=>{if(success){onDone(true);return}Promise.resolve().then(()=>{if(requested!==generation)return;playBundled(text,'de',{slow,onStatus,onDone})})}});requested=generation;return ok;
}
export function mountVoiceChoice(root){
 if(!root)return()=>{};
 const select=root.querySelector('select'),out=root.querySelector('[data-voice-status]'),test=root.querySelector('[data-voice-test]'),stop=root.querySelector('[data-voice-stop]'),confirm=root.querySelector('[data-voice-confirm]'),forget=root.querySelector('[data-voice-forget]');
 let previewed=null;
 const status=t=>{if(out)out.textContent=t};
 function refresh(){
  const best=chooseGermanVoice(germanVoices()),candidate=best?null:unlabelledVoice();
  if(select){select.replaceChildren(new Option(best?best.name:'German female voice unavailable',best?.voiceURI||'auto'));select.disabled=true}
  if(confirm)confirm.hidden=true;if(forget)forget.hidden=!best||!approved(best)||female(best);
  if(test)test.textContent=candidate?'▶ Test available German voice':'▶ Test voice';
  status(best?'Automatic German female voice: '+best.name+(approved(best)&&!female(best)?' (confirmed by you).':'. Tap Listen or Test voice.'):candidate?'A German voice is available but its gender is not labelled: '+candidate.name+'. Test the sample, then confirm only if it is a clear female voice.':voiceHelpText)
 }
 const preference=root.querySelector('[data-bundled-preference]');if(preference){try{preference.checked=JSON.parse(localStorage.getItem('pocket2:audio-bundled')||'false')===true}catch{};preference.onchange=()=>{stopGerman();try{localStorage.setItem('pocket2:audio-bundled',JSON.stringify(preference.checked))}catch{};status(preference.checked?'Bundled German audio selected.':'Natural device voice preferred.')}} const bundledTest=root.querySelector('[data-bundled-test]');if(bundledTest)bundledTest.onclick=()=>speakGerman('Guten Tag! Ich lerne Deutsch. Eins, zwei, drei. Viel Erfolg!',{forceBundled:true,onStatus:status});
 if(stop)stop.onclick=()=>{stopGerman();previewed=null;if(confirm)confirm.hidden=true;status('Playback stopped.')};
 if(test)test.onclick=()=>{
  previewed=null;if(confirm)confirm.hidden=true;
  const best=chooseGermanVoice(germanVoices()),candidate=best?null:unlabelledVoice();
  speakGerman('Guten Tag! Ich lerne Deutsch. Eins, zwei, drei. Viel Erfolg!',{previewVoice:candidate,onStatus:status,onDone:ok=>{if(ok&&candidate&&confirm){previewed=candidate;confirm.hidden=false;status('Was that a clear female German voice? Confirm only if it was. This is a device voice, not a human recording.')}}})
 };
 if(confirm)confirm.onclick=()=>{if(!previewed)return;try{localStorage.setItem(approvalKey,JSON.stringify({uri:previewed.voiceURI,name:previewed.name,lang:previewed.lang}))}catch{status('The browser could not save this voice. Enable browser storage.');return}previewed=null;globalThis.dispatchEvent?.(new Event('gpt-voice-change'));refresh()};
 if(forget)forget.onclick=()=>{stopGerman();try{localStorage.removeItem(approvalKey)}catch{};previewed=null;globalThis.dispatchEvent?.(new Event('gpt-voice-change'));refresh()};
 globalThis.speechSynthesis?.addEventListener?.('voiceschanged',refresh);globalThis.addEventListener?.('gpt-voice-change',refresh);refresh();const ready=setTimeout(()=>{if(!previewed)refresh()},700);
 return ()=>{clearTimeout(ready);globalThis.speechSynthesis?.removeEventListener?.('voiceschanged',refresh);globalThis.removeEventListener?.('gpt-voice-change',refresh)};
}
export function voicePanelHTML(){return `<section class="cp-panel voice-v191-panel" aria-label="German female pronunciation"><h3>German pronunciation</h3><p>One German female device voice is chosen automatically. Tap any Listen button. An unlabelled German voice can be used only after you test it and confirm it is female. This edition uses your device’s speech and does not include prerecorded audio.</p><button type="button" class="cp-button secondary" data-voice-test>▶ Test voice</button>  <button type="button" class="cp-button secondary" data-voice-stop>Stop</button><button type="button" class="cp-button secondary" data-voice-confirm hidden>Use this female voice</button><button type="button" class="cp-button secondary" data-voice-forget hidden>Clear confirmed voice</button><p role="status" aria-live="polite" data-voice-status></p><details><summary>Voice unavailable? Help</summary><p>Enable a German female voice in your device’s speech or accessibility settings. On Windows, look under Time & language → Speech. On Apple devices, look under Accessibility → Read & Speak or Spoken Content. On Android, look under Text-to-speech output. Restart the browser after installation. Voice availability and quality vary by device.</p><p>Without a compatible voice, try <a href="https://www.goethe.de/de/m/spr/ueb/ast.html" target="_blank" rel="noopener noreferrer">Goethe-Institut’s pronunciation trainer</a> (opens a new tab).</p></details></section>`}
export function bindVoicePlayers(root,tracks,{practice=false}={}){
 if(!root)return;
 const stop=()=>{stopGerman();root.querySelectorAll('audio').forEach(a=>a.pause())};
 root.querySelectorAll('[data-device-track]').forEach(btn=>{btn.onclick=()=>{const i=+btn.dataset.deviceTrack,t=tracks[i];if(!t)return;stop();const panel=btn.closest('[data-track-panel]'),out=panel?.querySelector('[data-track-status]');speakGerman(t.s,{slow:btn.dataset.speed==='slow',onStatus:msg=>{if(out)out.textContent=msg}})}});
 root.querySelectorAll('[data-stop-track]').forEach(btn=>btn.onclick=()=>{stop();const out=btn.closest('[data-track-panel]')?.querySelector('[data-track-status]');if(out)out.textContent='Playback stopped.'});
 root.querySelectorAll('audio').forEach(a=>a.addEventListener('play',()=>{stopGerman();root.querySelectorAll('audio').forEach(b=>{if(a!==b)b.pause()})}));
}
