import {speakOnSite} from './voice-v182.js';
export function speakEnglish(text,report=()=>{},slow=false){
 return speakOnSite(text,'en',{slow,onStatus:report});
}
