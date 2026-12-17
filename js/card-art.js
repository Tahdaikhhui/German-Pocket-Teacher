// Four small paper landscapes. They are decorative and never give away a word.
const tree = (x,y,k=1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-2 0v-9h-11l7-13h-5l7-11h-4l8-19 8 19H5l6 11H6l8 13H2v9" />`;
const forest = xs => xs.map(([x,y,k])=>tree(x,y,k)).join("");
const homes = (xs) => xs.map(([x,y,n,paint])=>`<g transform="translate(${x} ${y})">
  <path fill="${paint}" d="M0 0v-${n}l9-9 9 9V0Z"/><path d="M-2 -${n}l11-12 11 12h-3l-8-8-8 8" fill="#813d33"/>
  <path d="M4 -5v-5h3v5m4 0v-5h3v5M4 -15v-4h3v4m4 0v-4h3v4" fill="#395457"/></g>`).join("");
const train=`<path fill="#66554c" d="M0 75H600V120H0Z"/>
 <path stroke="#473d37" stroke-width="3" d="M0 74H600"/>
 <g fill="#b8cac0">${Array.from({length:12},(_,i)=>`<path transform="translate(${i*52-9} 84)" d="M0 36V19a20 20 0 0 1 40 0v17Z"/>`).join("")}</g>
 <g transform="translate(184,52)">
  <path fill="#ef523b" d="M0 20V5Q0 0 6 0H204q9 0 21 14l1 6Z"/>
  <path d="M0 15H225" stroke="#ffdc9d" stroke-width="3"/>
  <path stroke="#203e4d" stroke-width="7" stroke-dasharray="10 4" d="M6 8H201"/>
  <path d="M206 4h6l8 8h-14Z" fill="#233c43"/>
  <path d="M70 1V20M142 1V20" stroke="#923a2f" stroke-width="3"/>
 </g>`;
const city=`<path fill="#697496" d="M0 95V70h40V48h24v27h17V36h14v44h9V55h25v32h201v-8h17V63h12V41h24v45h20V65h17V47h24v41h80V68h46v35Z"/>
  <path fill="#3a405b" d="M467 96l4-58h4l4 58Z"/><path d="M473 8V49" stroke="#954338" stroke-width="3"/><circle cx="473" cy="36" r="11" fill="#585975"/><path d="M463 35h20" stroke="#ffdc94" stroke-width="4"/>
  <path d="M253 60h88l-7 9h-76Zm4 12h80" stroke="#513c49" stroke-width="5"/>
  <path d="M263 75v33m14 0V75m14 0v33m14 0V75m14 0v33m14 0V75" stroke="#583e45" stroke-width="7"/>`;
const river=`<path d="M0 86Q149 77 300 85t300-4v39H0Z" fill="#619db0"/>
 <path d="M153 93h74m16 9h65m98-11h72m-182 21h98" stroke="#ffeabe" stroke-width="3" stroke-linecap="round"/>
 <path d="M251 87h76l-13 12h-53Z" fill="#344d64"/><path d="M288 39v47" stroke="#474750" stroke-width="3"/>
 <path fill="#fff7de" d="M283 43v38h-29Z"/><path fill="#ed7257" d="M293 51v30h24Z"/>`;

export function landscape(level) {
 const sky = {A1:"#f2b54e",A2:"#f59956",B1:"#e78a84",B2:"#9898d7"}[level]||"#efb561";
 return `<svg viewBox="0 0 600 120" preserveAspectRatio="none" class="fc-art" aria-hidden="true">
   <circle cx="391" cy="51" r="31" fill="${sky}"/>
   <g fill="#fff" opacity=".85"><path d="M49 33q8-13 20-8 17-24 37-2 22-4 29 10Z"/><path d="M411 47q5-11 17-8 9-15 26-5 14-2 25 13Z"/></g>
   <path fill="none" stroke="#3d5c64" stroke-width="2" stroke-linecap="round" d="M202 13q6 0 9 5 6-6 12-6m10 13q7 0 9 5 5-5 9-5"/>
   <path fill="#9bb3be" d="M0 60L74 45l33 10 53-39 77 47 38-22 51 23 54-15 37 9 75-33 54 23 54-9v81H0Z"/>
   <path fill="#fcfaf0" d="M117 47l43-31 49 30-35-11 1 7-20-13-9 12-3-6ZM453 42l39-17 34 14-23-2-10-4-10 7-1-4Z"/>
   <path fill="#609892" d="M0 76l99-24 85 21 54-14 87 11 61-10 69 16 145-43v87H0Z"/>
   <path fill="#408073" d="M0 73Q72 50 169 91T397 80T600 63v57H0Z"/>
   ${level==="A1"?train:""}
   ${level==="B2"?city:""}
   ${level!=="A1"?homes([[108,90,32,"#e58464"],[128,90,21,"#ffe2a7"],[148,90,34,"#ebac73"],[167,90,26,"#ffe4b7"],[391,92,33,"#e16f52"],[411,92,25,"#ffcf7e"],[431,92,30,"#ffe7ae"]]):""}
   ${level==="A2"?river:""}
   <path fill="#275c54" d="M0 48Q99 100 240 119H0Zm600 17q-124 40-261 55h261Z"/>
   <g fill="#1b4942">${forest([[22,82,1.33],[57,89,.97],[79,90,.8],[103,106,.98],[136,110,.7],[161,111,.38],[464,118,.48],[493,110,.74],[539,99,1.22],[564,92,.85],[590,91,1.65]])}
   <path d="M0 76q122 32 236 44H0Zm600 23q-90 0-164 21h164Z"/></g></svg>`;
}
