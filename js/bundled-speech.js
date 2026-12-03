export function bundledSupported(){return false}
export function prepareBundled(){return false}
export function stopBundled(){}
export async function playBundled(_text,_lang,{onStatus=()=>{},onDone=()=>{}}={}){onStatus('This website uses device speech. Enable a compatible voice in your device settings.','unavailable');onDone(false);return false}
