import {speakEnglish} from './english-voice.js';
import {stopGerman,mountVoiceChoice,voicePanelHTML} from './voice-v182.js';
import {$,$$,h,path,icon,levels,level,activeLevel,get,set,read,write,sectionHead,empty,speech,message,data,params} from './core.js';
import {initAtlasShell} from './atlas-shell.js';
import {initWordLens} from './atlas-wordlens.js';
import {initPremiumUI} from './premium-ui-v16.js';
const dest=$('#app'),page=path[0]||'home';
const routes={mastery:'mastery',frequency:'frequency',academic:'academic',notebook:'notebook','dictionary-sources':'dictionary-sources',home:'home-v20',planner:'planner-v20',courses:'courses',lessons:'courses',library:'library',practice:'library',grammar:'reference',sounds:'reference',exams:'reference',workshop:'reference',gym:'unified',numbers:'unified',skills:'skills-v15',daily:'unified',reading:'v10',listening:'v10',writing:'v10',speaking:'v10',patterns:'v10',domains:'domains',review:'atlas',dictation:'atlas',mission:'mission',sentences:'sentences',insights:'insights'};
const oldRoutes={courses:'/German-Pocket-Teacher/courses/','a1-course':'/German-Pocket-Teacher/courses/A1/',guided:'/German-Pocket-Teacher/courses/A2/',study:'/German-Pocket-Teacher/library/',grammar:'/German-Pocket-Teacher/grammar/',practice:'/German-Pocket-Teacher/practice/',alphabet:'/German-Pocket-Teacher/sounds/',premium:'/German-Pocket-Teacher/plus/',updates:'/German-Pocket-Teacher/plus/#signup',daily:'/German-Pocket-Teacher/',assessment:'/German-Pocket-Teacher/exams/','exam-lab':'/German-Pocket-Teacher/exams/','grammar-gym':'/German-Pocket-Teacher/grammar/','dialogue-lab':'/German-Pocket-Teacher/workshop/','practice-arena':'/German-Pocket-Teacher/workshop/',review:'/German-Pocket-Teacher/practice/','memory-lab':'/German-Pocket-Teacher/practice/',diagnostic:'/German-Pocket-Teacher/exams/',milestones:'/German-Pocket-Teacher/courses/'};
const hash=location.hash.slice(1);
if(page==='home'&&Object.hasOwn(oldRoutes,hash))location.replace(oldRoutes[hash]);
function settings(){
 const theme=$('#theme'),panel=$('#settings'),toggle=$('#settingsButton'),nav=$('#nav'),menu=$('#menu');
 function sync(){const dark=get('dark',read('gpt-dark',false))===true;document.documentElement.dataset.theme=dark?'dark':'light';document.body.classList.toggle('reading',get('reading',false)===true);theme.innerHTML=icon(dark?'sun':'moon',19);theme.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');theme.title=theme.getAttribute('aria-label');$('#reading').checked=get('reading',false)===true;$('#slow').checked=get('slow',false)===true;$('#goal').value=String(get('goal',3));$('#preferred').value=activeLevel()}
 function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}
 theme.onclick=()=>{set('dark',document.documentElement.dataset.theme!=='dark');sync()};
 toggle.innerHTML=icon('settings');menu.innerHTML=icon('menu');
 toggle.onclick=()=>{const show=panel.hidden;close();panel.hidden=!show;toggle.setAttribute('aria-expanded',show)};
 menu.onclick=()=>{const show=!nav.classList.contains('open');close();nav.classList.toggle('open',show);menu.setAttribute('aria-expanded',show)};
 document.addEventListener('click',e=>{if(!e.target.closest('.utilities,.popover,#nav'))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const focus=!panel.hidden?toggle:nav.classList.contains('open')?menu:null;close();focus?.focus()}});
 for(const k of ['reading','slow'])$('#'+k).onchange=e=>{set(k,e.target.checked);sync();if(k==='slow')$$('audio').forEach(a=>a.playbackRate=e.target.checked?.75:1)};
 $('#goal').onchange=e=>{set('goal',+e.target.value);if(page==='home')load()};
 $('#preferred').onchange=e=>{set('level',level(e.target.value));if(page==='home')load();else message('Study desk level updated.')};
 const voiceSelect=$('#voiceChoice'),fallback=$('#basicFallback');
 if(fallback){fallback.checked=false;fallback.closest('label')?.remove()}if(get('voice-legacy-backup-v182',false))set('voice-legacy-backup-v182',false);
 if(voiceSelect){const wrapper=document.createElement('div');wrapper.innerHTML=voicePanelHTML();const oldHelp=$('#voiceHelp');voiceSelect.closest('label').replaceWith(wrapper);oldHelp?.remove();const dispose=mountVoiceChoice(wrapper.firstElementChild);window.addEventListener('pagehide',dispose,{once:true})}
 const stopBtn=document.createElement('button');stopBtn.type='button';stopBtn.className='iconbtn bare v20-voice-stop';stopBtn.textContent='■';stopBtn.setAttribute('aria-label','Stop audio');stopBtn.title='Stop audio';stopBtn.onclick=()=>{stopGerman();message('Playback stopped.')};document.querySelector('.utilities')?.prepend(stopBtn);window.addEventListener('pagehide',stopGerman);window.speechSynthesis?.getVoices();document.addEventListener('click' ,e=>{const b=e.target.closest('[data-say]');if(b)speech(b.dataset.say);const en=e.target.closest('[data-say-en]');if(en)speakEnglish(en.dataset.sayEn,message,get('slow',false))});
 window.addEventListener('pagehide',stopGerman);document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement)stopGerman()},true);window.addEventListener('storage',e=>{if(['pocket2:dark','pocket2:reading','pocket2:slow'].includes(e.key))sync()});sync()
}
function safeImport(v,depth=0){if(depth>12)return false;if(v===null||typeof v==='boolean')return true;if(typeof v==='string')return v.length<=16000;if(typeof v==='number')return Number.isFinite(v);if(Array.isArray(v))return v.length<=10000&&v.every(x=>safeImport(x,depth+1));if(typeof v==='object')return Object.keys(v).length<=10000&&Object.entries(v).every(([k,x])=>!['__proto__','constructor','prototype'].includes(k)&&k.length<=200&&safeImport(x,depth+1));return false}
function resources(){
 dest.innerHTML='<p><a href="/German-Pocket-Teacher/library/">Explore the study vocabulary</a> · <a href="/German-Pocket-Teacher/notebook/">My vocabulary notebook</a></p>'+sectionHead('Free learning','Resources and study guides','Find detailed workbooks, printable exercises, and independent free German-learning websites. Browse without a long scroll.')+'<section class="paper" id="backupPanel"><h2>Your progress backup</h2><p>Move your saved learning work to another device using a private JSON file. Import adds records not already saved in this browser.</p><div class="actions"><button id="export">Download progress</button><label class="field">Import progress<input type="file" id="restore" accept=".json,application/json"></label></div><p id="backupState" role="status"></p></section>';
 const valid=k=>/^pocket2:(?:mastery|notebook|certification|skills-v15|mission|sentences|atlas|save|note|review|lesson|lesson-answers|answer-v10|event|exam|draft|gram|last|gram-reviewed|gram-draft|gym-history|gym-misses|gym-record|daily-unified|skill-draft|skill-answer|domain):[\w:-]{1,150}$/.test(k)||/^pocket2:(?:goal|level|reading|slow|dark|audio-bundled|daily-length|voice-id|voice-approved-v192|basic-fallback|voice-legacy-backup-v182)$/.test(k)||/^pocket2:foundation:(?:(?:answers|done|draft|typed|spoken):[a-z0-9-]{1,50}|last-unit)$/.test(k)||/^gpt-(?:bookmarks|known|a1-done|guided-completed|daily-level|dark|sr-v1|exam-drafts|heavy-grammar-history|practice-arena-v1|memory-history-v1)$/.test(k);
 $('#export').onclick=()=>{try{const storage={};for(const k of Object.keys(localStorage))if(valid(k))storage[k]=read(k,null);const blob=new Blob([JSON.stringify({app:'german-pocket-teacher',schema:3,storage},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='german-pocket-teacher-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);$('#backupState').textContent='Backup created.'}catch{$('#backupState').textContent='Progress storage is unavailable.'}};
 $('#restore').onchange=async e=>{const f=e.target.files[0];if(!f)return;const added=[];try{
 if(f.size>5e6)throw Error();const d=JSON.parse(await f.text());if(d.app!=='german-pocket-teacher'||![2,3].includes(d.schema)||!d.storage||typeof d.storage!=='object'||Array.isArray(d.storage))throw Error();
 for(const [k,v] of Object.entries(d.storage)){if(!valid(k)||localStorage.getItem(k)!==null)continue;
 if(['pocket2:dark','pocket2:slow','pocket2:reading'].includes(k)&&typeof v!=='boolean')continue;if(k==='pocket2:goal'&&![3,5,10].includes(v))continue;if(k==='pocket2:level'&&!levels.includes(v))continue;if(k==='pocket2:voice-id'&&(typeof v!=='string'||v.length>300))continue;if(['pocket2:basic-fallback','pocket2:voice-legacy-backup-v182'].includes(k)&&typeof v!=='boolean')continue;
 if(k.startsWith('pocket2:note:')||k.startsWith('pocket2:draft:')||k.startsWith('pocket2:skill-draft:')||k.startsWith('pocket2:gram-draft:')||k.startsWith('pocket2:foundation:draft:')||k.startsWith('pocket2:foundation:typed:')||/^pocket2:domain:[\w-]+:draft$/.test(k)||/^pocket2:atlas:dictation:[\w-]+$/.test(k)){if(typeof v!=='string'||v.length>16000)continue}
 if(!safeImport(v))continue;const raw=JSON.stringify(v);if(raw.length>500000)continue;localStorage.setItem(k,raw);added.push(k)}
 if(added.some(k=>/^gpt-(bookmarks|known|sr-v1)/.test(k)))localStorage.removeItem('pocket2:migrated-items');
 $('#backupState').textContent=added.length+' missing records added.';
 }catch{for(const k of added)localStorage.removeItem(k);$('#backupState').textContent='Could not import this file. Choose a German Pocket Teacher progress backup.'}e.target.value=''}
}
function plus(){const form=$('#signup');if(!form)return;const notice=document.createElement('p');notice.className='genesis-status';notice.textContent='Membership is not open yet. All current study and mock examinations remain free; no personal information is being collected.';form.replaceWith(notice)}
async function load(){try{
 if(page==='pre-a1'){const view=await import('./foundation.js');await view.foundation()}else if(Object.hasOwn(routes,page)){const view=await import('./'+routes[page]+'.js');await view[page==='home'?'academyHome':page==='dictionary-sources'?'dictionarySources':page]()}
 else if(page==='resources'){resources();await(await import('./unified.js')).resources()}else if(page==='plus')plus();
 if(page!=='planner'&&typeof initPremiumUI==='function') initPremiumUI()
 }catch(e){console.error(e);dest.innerHTML=empty('Study content could not load','Check your connection and open the site through a web server.','/German-Pocket-Teacher/','Study desk')+'<button id="reload">Try again</button>';$('#reload').onclick=()=>location.reload()}}
settings();initAtlasShell();initWordLens();load();

window.addEventListener('pagehide',stopGerman);
