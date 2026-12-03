import {h,shuffle,listen} from './core.js';
const clean=s=>s.normalize('NFKC').toLocaleLowerCase('de').replace(/[.,!?"„“”«»;:…]/g,'').replace(/\s+/g,' ').trim();
export function typeGerman(el,item,done){
 el.innerHTML='<form><label class="field">Type the German expression, including its article when shown.<input id="typed" maxlength="350" required autocomplete="off" spellcheck="false"></label><button class="primary sectiongap" type="submit">Check German</button></form><div role="status" class="feedback"></div>';
 const form=el.querySelector('form'),feedback=el.querySelector('[role=status]');
 form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;const correct=clean(form.querySelector('input').value)===clean(item.de);form.querySelector('input').readOnly=true;form.querySelector('button').disabled=true;feedback.innerHTML=(correct?'Correct. ':'Compare with the model. ')+'<strong lang="de">'+h(item.de)+'</strong> '+listen(item.de);done(correct)}
}
export function wordOrder(el,item,done){
 const tokens=item.de.match(/[^\s]+/gu)||[],choices=shuffle(tokens.map((word,i)=>({i,word}))),selected=[];
 if(tokens.length>1&&choices.every((x,i)=>x.word===tokens[i]))choices.push(choices.shift());
 el.innerHTML='<p>Choose the words in order to reconstruct the model sentence. Select a chosen word to remove it.</p><div id="made" class="chips"></div><p id="preview" aria-live="polite"></p><div class="choices" id="available"></div><button id="judge" class="primary sectiongap">Check sentence</button><p class="feedback" role="status"></p>';
 const made=el.querySelector('#made'),available=el.querySelector('#available'),judge=el.querySelector('#judge');
 function draw(){
  made.innerHTML=selected.map((i,j)=>'<button type="button" data-remove="'+j+'" aria-label="Remove '+h(tokens[i])+'">'+h(tokens[i])+'</button>').join('');available.innerHTML=choices.map(x=>'<button type="button" data-add="'+x.i+'" '+(selected.includes(x.i)?'disabled':'')+'>'+h(x.word)+'</button>').join('');el.querySelector('#preview').textContent=selected.map(i=>tokens[i]).join(' ');judge.disabled=selected.length!==tokens.length
 }
 available.onclick=e=>{const b=e.target.closest('[data-add]');if(b&&!b.disabled){selected.push(+b.dataset.add);draw();(available.querySelector('button:not(:disabled)')||judge).focus()}};
 made.onclick=e=>{const b=e.target.closest('[data-remove]');if(b){selected.splice(+b.dataset.remove,1);draw();available.querySelector('button:not(:disabled)')?.focus()}};
 judge.onclick=()=>{const pass=selected.map(i=>tokens[i]).join(' ')===tokens.join(' ');el.querySelectorAll('button').forEach(b=>b.disabled=true);el.querySelector('.feedback').textContent=(pass?'Correct. ':'The model order is: ')+item.de;done(pass)};draw()
}
