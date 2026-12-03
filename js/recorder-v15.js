// Explicit opt-in browser microphone recording. Audio is never uploaded or silently stored.
export function mountRecorder(host, id='speaking') {
 if(!host)return ()=>{};
 host.innerHTML=`<div class="recorder-v15" role="group" aria-label="Voice practice recorder">
 <div class="recorder-actions"><button type="button" class="rec-start">● Start recording</button><button type="button" class="rec-stop" disabled>■ Stop</button><a class="button rec-download" hidden download="german-speaking-practice.webm">Download my recording</a></div>
 <audio class="rec-playback" hidden controls preload="metadata" aria-label="Your voice recording"></audio>
 <p class="rec-status fine" role="status" aria-live="polite">Optional: record yourself and listen back. The audio stays on this device until you leave the page; download it to keep a copy.</p>
 </div>`;
 const start=host.querySelector('.rec-start'),stop=host.querySelector('.rec-stop'),playback=host.querySelector('audio'),download=host.querySelector('.rec-download'),status=host.querySelector('.rec-status');
 let stream=null,recorder=null,chunks=[],url=null,closed=false;
 const halt=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}};
 const disposeUrl=()=>{if(url){URL.revokeObjectURL(url);url=null}};
 function cleanup(){closed=true;if(recorder&&recorder.state!=='inactive'){try{recorder.stop()}catch{}}halt();disposeUrl()}
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){
  start.disabled=true;status.textContent='Microphone recording is unavailable in this browser. You can still practise aloud and mark the task as done.';
  return cleanup;
 }
 start.addEventListener('click',async()=>{
  if(closed)return;start.disabled=true;status.textContent='Requesting microphone permission…';
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(closed){halt();return}
   const choices=['audio/webm;codecs=opus','audio/webm','audio/mp4'];
   const mime=choices.find(t=>MediaRecorder.isTypeSupported?.(t));
   recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);chunks=[];
   recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
   recorder.onerror=()=>{status.textContent='Recording failed. Please try again or practise without recording.';stop.disabled=true;start.disabled=false;halt()};
   recorder.onstop=()=>{halt();if(closed)return;
    if(!chunks.length){status.textContent='The recording was empty. Please try again.';start.disabled=false;stop.disabled=true;return}
    disposeUrl();const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});url=URL.createObjectURL(blob);
    playback.src=url;playback.hidden=false;download.href=url;download.download=id+'.'+(blob.type.includes('mp4')?'m4a':'webm');download.hidden=false;
    status.textContent='Recording ready. Play it back, then download it if you want to keep it. Nothing was uploaded.';
    start.disabled=false;stop.disabled=true;
   };
   playback.pause();playback.hidden=true;download.hidden=true;recorder.start();stop.disabled=false;
   status.textContent='Recording… speak naturally, then press Stop.';
  }catch(err){halt();start.disabled=false;stop.disabled=true;
   status.textContent=err?.name==='NotAllowedError'?'Microphone permission was denied. Allow access in browser settings, or practise without recording.':'Could not start the microphone. Use HTTPS, check microphone access, or practise aloud.';
  }
 });
 stop.addEventListener('click',()=>{if(recorder?.state==='recording'){stop.disabled=true;status.textContent='Finishing recording…';recorder.stop()}});
 return cleanup;
}
