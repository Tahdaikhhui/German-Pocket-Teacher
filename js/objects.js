// Layered illustrations for the stages of the journey, kept independent of typography.
const paths = {
  C2: `<ellipse cx="50" cy="85" rx="36" ry="6" fill="#502535" opacity=".17"/>
  <g transform="rotate(12 50 49)">
    <circle cx="50" cy="13" r="9" fill="none" stroke="#b97030" stroke-width="5"/>
    <circle cx="50" cy="12" r="9" fill="none" stroke="#ffcb72" stroke-width="3"/>
    <circle cx="50" cy="54" r="36" fill="url(#shadow)"/>
    <circle cx="50" cy="49" r="36" fill="url(#lit)"/>
    <circle cx="50" cy="49" r="31" fill="#ffda90" stroke="#a44a41" stroke-width="1.5"/>
    <circle cx="50" cy="49" r="26" fill="#183b54"/>
    <circle cx="50" cy="49" r="22" fill="none" stroke="#fddb97" stroke-width="3.5" stroke-dasharray="1 6.66"/>
    <path d="M50 24l4 20 18 5-18 4-4 20-4-20-19-4 19-5Z" fill="#68acbd"/>
    <path d="M34 65L46 44 66 33 54 54Z" fill="#fff7d5"/>
    <path d="M46 44L66 33 54 54 50 49Z" fill="#ff754e"/>
    <path d="M50 49L66 33 54 54Z" fill="#c53b42"/>
    <circle cx="50" cy="49" r="4" fill="#ffc357" stroke="#fff2bc" stroke-width="2"/>
  </g>`,
  C1: `<ellipse cx="50" cy="83" rx="34" ry="6" fill="#117478" opacity=".2"/>
  <path d="M23 50h38l7 14v13Q46 90 16 77V64Z" fill="url(#shadow)"/>
  <path d="M23 50h38l7 14Q46 75 16 64Z" fill="url(#lit)"/>
  <rect x="22" y="46" width="40" height="10" rx="4" fill="#14616b"/>
  <ellipse cx="42" cy="47" rx="20" ry="5" fill="#62d8c7"/><ellipse cx="42" cy="47" rx="15" ry="3" fill="#103b4e"/>
  <path d="M43 46Q44 12 90 5L84 20 74 23 81 24 71 34Q57 43 43 46" fill="#df882b"/>
  <path d="M42 45Q40 10 90 5L69 24 55 32Z" fill="#ffd977"/>
  <path d="M40 49Q53 27 82 11" stroke="#fff4c3" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M30 12l3 8 7 3-7 2-3 8-3-8-8-2 8-3Z" fill="#f2b345"/>
  <path d="M29 65l4 5-4 6-4-6Z" fill="#ffdf8c"/>`,
  "Pre-A1": `<ellipse cx="52" cy="81" rx="28" ry="7" fill="#6db38a"/><ellipse cx="51" cy="79" rx="27" ry="6" fill="#92d59c"/><path d="M53 80Q57 50 40 37M53 61Q54 44 72 32" fill="none" stroke="#207757" stroke-width="5" stroke-linecap="round"/><path d="M51 55Q14 62 12 25Q47 18 51 55Z" fill="url(#shadow)"/><path d="M51 55Q38 39 12 25Q47 18 51 55Z" fill="url(#lit)"/><path d="M54 48Q49 13 90 11Q91 49 54 48" fill="url(#lit)"/><path d="M54 48Q68 27 90 11Q91 49 54 48" fill="url(#shadow)"/>`,
  A1: `<g transform="rotate(-10 50 50)"><path d="M12 46Q10 40 18 39L60 34 90 53V73L46 82Q40 84 35 81L12 66Z" fill="url(#shadow)"/><path d="M45 67L87 58V70L45 79" fill="#fff3da"/><path d="M45 72L85 64" stroke="#c1a788"/><path d="M13 42L55 34L90 53 43 64Z" fill="#ffa867"/><path d="M19 37V25Q18 21 24 20L65 13L88 32V50L45 58Q40 59 36 56L21 44Z" fill="url(#shadow)"/><path d="M45 41L86 33V46L45 54" fill="#fff6de"/><path d="M46 48L85 40" stroke="#d6b295"/><path d="M20 22L62 11Q65 10 68 13L88 31 44 40Q41 41 38 39Z" fill="url(#lit)"/><path d="M29 20L50 38" stroke="#ffee96" stroke-width="3"/><path fill="#c85429" d="M69 43L77 41V62L73 59L69 65Z"/></g>`,
  A2: `<path d="M39 47Q39 34 55 34H76Q93 34 93 50V61Q93 71 83 73L84 86 67 75H55Q38 75 38 60Z" fill="url(#shadow)"/><path d="M10 32Q10 14 28 14H52Q72 14 72 33V45Q72 61 56 61H40L19 76 21 59Q10 56 10 45Z" fill="#2778a4"/><path d="M9 30Q9 12 27 12H51Q69 12 69 30V42Q69 57 54 57H38L19 71 21 56Q9 53 9 41Z" fill="url(#lit)"/><g fill="white"><circle cx="24" cy="35" r="4"/><circle cx="39" cy="35" r="4"/><circle cx="54" cy="35" r="4"/></g>`,
  B1: `<path d="M7 39L37 29 63 38 85 29 95 70 65 83 36 73 7 84Z" fill="url(#shadow)"/><path d="M7 35L37 25 63 34 85 25 95 66 65 79 36 69 7 80Z" fill="#fff2cb"/><path d="M37 25L63 34 65 79 36 69Z" fill="#d4bbee"/><path d="M13 71Q17 43 36 56T70 61L84 50" fill="none" stroke="#8367bb" stroke-width="3" stroke-dasharray="5 4"/><path d="M59 59Q24 23 48 10Q63 2 75 14Q89 30 59 59" fill="url(#shadow)"/><path d="M57 56Q24 23 47 9Q62 2 72 15Q82 29 57 56" fill="url(#lit)"/><circle cx="57" cy="26" r="8" fill="#fff9ee"/>`,
  B2: `<path d="M20 37V64Q48 89 80 63V37Z" fill="url(#shadow)"/><path d="M20 43L50 59 80 43V50L50 66 20 51" fill="#892d2d"/><path d="M3 34L48 13 96 33V39L50 61 3 39Z" fill="url(#shadow)"/><path d="M3 34L48 12 96 33 50 56Z" fill="url(#lit)"/><path d="M48 32L84 45V67" stroke="#ffbd4d" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M84 61Q91 66 90 80H78Q77 66 84 61" fill="#f3a32f"/><ellipse cx="48" cy="32" rx="6" ry="4" fill="#ffe5a6"/>`,
};
const colors = {
  C2: ["#ffce91", "#dc6673", "#85365d"],
  C1: ["#84e4d9", "#20a5ad", "#07576c"],
  "Pre-A1": ["#9ede7c", "#3baa64", "#11634d"],
  A1: ["#ffde72", "#ff9f32", "#bf5119"],
  A2: ["#91dcf9", "#42a5e6", "#2455a0"],
  B1: ["#dac4fc", "#9d7aec", "#553589"],
  B2: ["#ffb18b", "#ed6a50", "#a02e30"],
};
export function object(level) {
  const [light, mid, deep] = colors[level];
  return `<svg viewBox="0 0 100 96" aria-hidden="true" class="stage-art"><defs><linearGradient id="lit" x1="0" x2=".55" y1="0" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient><linearGradient id="shadow" x2=".8" y2=".6"><stop stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>${paths[level]}</svg>`
    .replaceAll("lit", "lt" + level)
    .replaceAll("shadow", "sh" + level);
}
