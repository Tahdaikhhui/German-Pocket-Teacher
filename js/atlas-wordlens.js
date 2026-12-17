import {stopGerman} from './voice-v182.js';
import {h,data,get,set,listen,dictionaryForms,dictionaryRank} from './core.js';

// Open an inline dictionary preview instead of navigating away from a lesson.
// Only report exact published entry matches; inflections and unknown terms remain unresolved.
export function initWordLens(){
 const layer=document.createElement('div');layer.className='atlas-lens-overlay';layer.hidden=true;
 layer.innerHTML='<div class="atlas-lens-backdrop" data-close></div><section class="atlas-lens-dialog" role="dialog" aria-modal="true" aria-label="German word quick look"><div class="atlas-lens-header"><span>WORD LENS · QUICK LOOK</span><button type="button" id="lensClose" aria-label="Close word details">✕</button></div><div id="lensBody" aria-live="polite"></div></section>';
 document.body.append(layer);
 const body=layer.querySelector('#lensBody'),closeBtn=layer.querySelector('#lensClose');let lastFocus=null,term='';
 const clean=s=>String(s||'').normalize('NFC').toLocaleLowerCase('de').trim();
 function close(){if(layer.querySelector('[data-playing]'))stopGerman();layer.hidden=true;lastFocus?.focus?.()}
 function card(e){return '<article class="atlas-lens-entry"><div class="atlas-lens-title"><b lang="de">'+h(e.de)+'</b><span>'+h(e.pos||e.kind||'')+' · '+h(e.level||'')+'</span></div><p>'+h(e.en)+'</p>'+'<div class="actions">'+listen(e.audioText||e.de,'Hear headword')+
    '<button type="button" data-lens-save="'+h(e.id)+'" aria-pressed="'+get('save:'+e.id,false)+'">'+(get('save:'+e.id,false)?'Saved':'Save')+'</button>'+
    '<a class="button" href="/German-Pocket-Teacher/practice/?card='+encodeURIComponent(e.id)+'">Practise</a></div>'+(e.example?.de?'<blockquote><p lang="de">'+h(e.example.de)+'</p><p>'+h(e.example.en||'')+'</p></blockquote>':'')+'</article>'}
 async function open(word,from){term=word;lastFocus=from;layer.hidden=false;body.innerHTML='<h2 lang="de">'+h(word)+'</h2><p class="muted">Looking up a dictionary entry…</p>';closeBtn.focus();
  try{const lex=await data('lexicon.v2');if(layer.hidden||term!==word)return;
   const entries=Array.isArray(lex.entries)?lex.entries:[];
   const exact=entries.map(e=>({e,r:dictionaryRank(dictionaryForms(e),word,'de')})).filter(x=>x.r===0||x.r===2).sort((a,b)=>a.r-b.r).slice(0,5).map(x=>x.e);
   body.innerHTML='<h2 lang="de">'+h(word)+'</h2>'+(exact.length?'<p class="fine">'+exact.length+' dictionary '+(exact.length>1?'entries':'entry')+' found. Matches use headwords and stored inflected forms.</p>'+exact.map(card).join(''):'<p>No dictionary headword matches this word form. It may be inflected, part of an expression, or absent from this release. Open the dictionary for a wider search.</p>')+
   '<div class="actions atlas-lens-actions">'+(exact.some(e=>(e.audioText||e.de)===word)?'':listen(word,'Hear selected form'))+'<a class="button primary" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(word)+'">Search full dictionary ↗</a></div>';
  }catch{body.innerHTML='<h2 lang="de">'+h(word)+'</h2><p>The dictionary file could not load. You can still search the full vocabulary library.</p><a class="button primary" href="/German-Pocket-Teacher/library/?q='+encodeURIComponent(word)+'">Open dictionary ↗</a>'}
 }
 document.addEventListener('click',e=>{const a=e.target.closest('a.german-term');if(!a||!a.matches('a[href^="/German-Pocket-Teacher/library/?q="]')||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();const w=new URL(a.getAttribute('href'),'https://pocket.local').searchParams.get('q')||a.textContent?.trim();if(w)open(w,a)});
 body.addEventListener('click',e=>{
   const b=e.target.closest('[data-lens-save]');if(!b)return;
   const id=b.dataset.lensSave,value=!get('save:'+id,false);
   if(!set('save:'+id,value)){b.textContent='Save failed. Retry';return}
   b.setAttribute('aria-pressed',String(value));b.textContent=value?'Saved':'Save';
   document.dispatchEvent(new CustomEvent('word-bookmark',{detail:{id,value}}));
 });
 closeBtn.onclick=close;layer.querySelector('[data-close]').onclick=close;
 document.addEventListener('keydown',e=>{if(layer.hidden)return;if(e.key==='Escape'){e.preventDefault();close()}if(e.key==='Tab'){const focusable=[closeBtn,...layer.querySelectorAll('a[href],button:not([disabled])')].filter(x=>x!==closeBtn);
   const all=[closeBtn,...focusable],i=all.indexOf(document.activeElement);if(!e.shiftKey&&i===all.length-1){e.preventDefault();closeBtn.focus()}else if(e.shiftKey&&i===0){e.preventDefault();all.at(-1)?.focus()}}
 });
}
