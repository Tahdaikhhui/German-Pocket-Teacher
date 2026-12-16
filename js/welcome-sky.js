// One small, self-contained illustration per greeting. A clock change should
// never wait for an image download or show yesterday's sky alongside new text.
function gradient(id, ...colors) {
  const stops = colors.map((color, i) =>
    `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`
  );
  return `<linearGradient id="gp-${id}" x2="0" y2="1">${stops.join("")}</linearGradient>`;
}

// These are fixed drawing coordinates. Use inline CSS so the global
// reduced-motion reset cannot move every star and tree to the origin.
function star(x, y, r) {
  return `<path style="transform:translate(${x}px,${y}px) scale(${r / 10})"
    d="M0-11 Q1-1 9 0 Q1 1 0 11 Q-1 1-9 0 Q-1-1 0-11Z"/>`;
}

function pine(x, y, scale) {
  return `<path style="transform:translate(${x}px,${y}px) scale(${scale})"
    d="M0 0L-5 12H-2L-8 21H-4L-11 32H-2V37H2V32H11L4 21H8L2 12H5Z"/>`;
}

function scene(id, backdrop, layers) {
  return `<svg data-scene="${id}" viewBox="0 0 112 112" width="112" height="112"
    aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="gp-${id}-edge"><circle cx="56" cy="56" r="50"/></clipPath>
      ${gradient(id, ...backdrop)}
    </defs>
    <g clip-path="url(#gp-${id}-edge)">
      <rect width="112" height="112" fill="url(#gp-${id})"/>
      ${layers}
    </g>
    <circle cx="56" cy="56" r="50" stroke="#fff" stroke-opacity=".72" stroke-width="2.4" fill="none"/>
  </svg>`;
}

function sunrise() {
  return scene("sunrise", ["#69cce0", "#fff2b9", "#ffbc55"], `
    ${gradient("dawn", "#fff7a4", "#ffc033", "#ff812b")}
    <circle cx="55" cy="64" r="35" fill="#fff1a1" opacity=".62"/>
    <path d="M55 19V29M34 25l5 8M76 25l-5 8M18 41l8 4M92 41l-8 4"
      stroke="#fffef1" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="55" cy="64" r="25" fill="url(#gp-dawn)" stroke="#fff9c4" stroke-width="2"/>
    <path d="M0 66L24 48 47 65 61 58 69 61 87 45 112 66V98H0Z" fill="#5dabb0"/>
    <path d="M73 57L87 45 99 55 91 52 87 55 84 51Z M15 55L24 48 33 55 25 53 23 56Z" fill="#fffdf1"/>
    <path d="M-5 75Q21 50 59 71Q88 85 114 76V112H-5Z" fill="#c3df6b"/>
    <path d="M112 60Q71 56 16 100L113 113Z" fill="#579e5b"/>
    <path d="M0 71Q42 69 96 108H0Z" fill="#247667"/>
    <g fill="#135758">${pine(21,51,.98)}${pine(35,62,.66)}${pine(92,57,.95)}${pine(81,64,.64)}
      <path d="M110 72Q61 87 43 111H110Z"/></g>
    <path d="M42 75Q61 77 68 66Q84 62 91 63Q66 66 70 71Q72 77 54 79Z" fill="#fff4bb"/>
  `);
}

function midday() {
  const rays = Array.from({length:12}, (_, i) =>
    `<path style="transform-origin:56px 51px;transform:rotate(${30 * i}deg)" d="M56 14V22"/>`).join("");
  return scene("midday", ["#197ac9", "#63ceff", "#daf9ff"], `
    ${gradient("sun", "#fff9a1", "#ffdf37", "#ffae18")}
    <circle cx="56" cy="51" r="36" fill="#b3f2ff" opacity=".32"/>
    <g stroke="#fff6ae" stroke-width="5.7" stroke-linecap="round">${rays}</g>
    <circle cx="56" cy="51" r="21.5" fill="url(#gp-sun)" stroke="#fff7ac" stroke-width="2"/>
    <path d="M41 47Q43 38 53 36" fill="none" stroke="#fffecc" stroke-width="4" stroke-linecap="round"/>
    <path d="M-4 86Q-1 61 16 70C25 51 47 61 46 77Q60 75 62 89H0Z" fill="#e2f6ff"/>
    <path d="M52 91Q53 79 65 80C65 61 85 58 93 71Q109 64 113 82V99H52Z" fill="#faffff"/>
    <path d="M-4 88C1 78 14 77 21 81C29 64 55 69 54 88Q68 84 74 97Q95 90 111 98V112H0Z" fill="white"/>
  `);
}

function afternoon() {
  return scene("kite", ["#398bbf", "#a3dded", "#ffdf93"], `
    ${gradient("field", "#ffe37c", "#e8a347")}
    <circle cx="26" cy="42" r="21" fill="#fff3b3" opacity=".45"/>
    <circle cx="26" cy="42" r="14" fill="#fff1a2"/>
    <path d="M-3 55Q6 38 18 43C23 30 39 32 43 46Q52 44 56 55Z" fill="#fffcf0"/>
    <path d="M67 69Q71 61 79 62C84 43 104 54 106 60H116V69Z" fill="#fff6db"/>
    <path d="M0 69Q34 65 70 86L110 101V111H0Z" fill="#7aab72"/>
    <path d="M0 101Q66 66 114 76V112H0Z" fill="url(#gp-field)"/>
    <path d="M48 111Q63 89 108 81Q78 90 68 111M80 110Q89 95 107 91L98 107" fill="#cf7839"/>
    <path d="M66 61C64 81 38 52 28 78" stroke="#753740" stroke-width="2" fill="none"/>
    <g fill="#ce3830">
      <path d="M48 62L56 68 49 73Z M60 65L54 68 58 75Z"/>
      <path d="M31 64L39 66 37 73Z M41 60L39 66 47 67Z"/>
    </g>
    <g style="transform-origin:71px 39px;transform:rotate(17deg)">
      <path d="M71 14L92 33 71 64 50 33Z" fill="#f74435" stroke="#fff5ce" stroke-width="2" stroke-linejoin="round"/>
      <path d="M71 15V33H51Z" fill="#fff0ae"/><path d="M71 33H91L71 63Z" fill="#aa2446"/>
      <path d="M71 15V63M51 33H91" fill="none" stroke="#fff7dc" stroke-width="1.6"/>
    </g>
  `);
}

function sunset() {
  return scene("sunset", ["#533882", "#e76970", "#ffba59", "#f55e46"], `
    ${gradient("lake", "#ff8761", "#c25a78", "#554576")}
    <circle cx="56" cy="64" r="37" fill="#ff8445" opacity=".42"/>
    <circle cx="56" cy="64" r="29" fill="#ffb24a" opacity=".66"/>
    <circle cx="56" cy="64" r="22" fill="#fff18e"/>
    <path d="M15 35H39M76 42H100M71 37H86" stroke="#ffb17c" stroke-linecap="round" stroke-width="2.4"/>
    <path d="M35 23Q41 23 44 28Q46 23 52 21M56 32Q60 32 62 35Q64 32 68 31"
      stroke="#432a5b" stroke-linecap="round" stroke-width="2.6" fill="none"/>
    <path d="M0 64V47L23 56 32 54 48 64M112 64V44L91 49 78 59 68 64" fill="#8d4066"/>
    <path d="M0 63H112V112H0Z" fill="url(#gp-lake)"/>
    <path d="M28 63H83M38 69H73M46 75H69M43 81H62M50 87H62M53 93H57"
      stroke="#ffe693" stroke-width="3.3" stroke-linecap="round"/>
    <g fill="#392d59">
      <path d="M0 54L22 63 29 68H0M112 53L90 59 80 66H112M0 69Q24 73 41 94L68 112H0M112 78Q86 79 51 112H112Z"/>
      ${pine(19,56,.94)}${pine(93,63,.81)}${pine(83,71,.65)}
    </g>
  `);
}

function starlight() {
  return scene("stars", ["#131943", "#2e3e92", "#896aca"], `
    ${gradient("moon", "#fffbd6", "#ffdf82", "#ffbb58")}
    <circle cx="59" cy="46" r="32" fill="#949bf8" opacity=".2"/>
    <path d="M63 20A27 27 0 1 0 84 60A24 24 0 0 1 63 20Z"
      fill="url(#gp-moon)" stroke="#fff3ad" stroke-width="1.3"/>
    <g fill="#fff7cd">
      ${star(76,34,9)}${star(27,32,6)}${star(22,54,7)}${star(91,52,5)}${star(68,46,4)}
      <circle cx="43" cy="18" r="1.7"/><circle cx="32" cy="45" r="1.5"/>
      <circle cx="17" cy="48" r="1.3"/><circle cx="72" cy="19" r="1.6"/>
      <circle cx="89" cy="39" r="1.6"/><circle cx="69" cy="71" r="1.3"/>
      <circle cx="95" cy="64" r="1.4"/><circle cx="33" cy="68" r="1.5"/>
    </g>
    <path d="M0 94L31 72 44 81 52 77 60 80 83 66 112 88V112H0" fill="#32376e"/>
    <path d="M0 71L33 84 56 90 85 78 112 75V112H0Z" fill="#161e49"/>
    <g fill="#0f1639">${pine(28,64,.9)}${pine(19,52,1)}${pine(91,63,.9)}
      <path d="M42 87L54 77 66 87H63V99H45V87Z"/>
    </g>
    <path d="M50 87h3v5h-3zm6 0h3v5h-3zM72 89h3v3h-3zM38 91h3v3h-3z" fill="#ffe08c"/>
  `);
}

const skies = { morning: sunrise, day: midday, afternoon, evening: sunset, night: starlight };

export function welcomeSky(period) {
  return skies[period]();
}
