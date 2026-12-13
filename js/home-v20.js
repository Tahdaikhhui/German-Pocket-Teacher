import {desk,suggested,exams} from "./desk.js?v=academy31";
import {practiceLink} from './recall.js?v=academy31';
import { $, h, icon, activeLevel } from "./core.js";
import { journey, stageList, base, meter, arrow } from "./journey.js";
const tools = [
  ["Vocabulary", "library", "cards", "Find a word or save it for later"],
  ["Grammar", "grammar", "layers", "See how sentences fit together"],
  [
    "Listening",
    "listening",
    "headphones",
    "Hear a message and check the details",
  ],
  ["Speaking", "speaking", "sound", "Record and compare your voice"],
  ["Reading", "reading", "book", "Read a story with word lookup"],
  ["Writing", "writing", "pen", "Draft a reply and check a model"],
  ["Flashcards", "practice", "bookmark", "Review the words you’re learning"],
  ["Mock exams", "certification", "clock", "Try a timed A1 or A2 paper"],
];
export async function academyHome() {
  const study = await journey(),
    { current, complete, all } = study,first=suggested(study);
  const action =
    complete === all.length
      ? "Review lessons"
      : current
        ? "Continue learning"
        : "Start learning";
  const frame=document.createElement("template");
  frame.innerHTML = `<section class="landscape">
 <img class="scenery" srcset="${base}assets/alpine-express-sm.webp 800w, ${base}assets/alpine-express.webp 1774w" sizes="(max-width: 760px) 106vw, (min-width: 1350px) 880px, 66vw" src="${base}assets/alpine-express.webp" width="1774" height="887" fetchpriority="high" alt="">
 <div class="welcome">
 <div class="kicker"><i class="flag-de"></i> German from Pre-A1 to B2</div>
 <h1>Learn German,<br><em>at your own pace.</em></h1>
 <p>${current||first!==study.first ? `<b>${first.level} · ${h(first.title)}</b><br>${h(first.goal||first.plan?.outcome)}` : "Build confidence with guided lessons, everyday conversations and exam practice."}</p>
 <div class="ctas"><a class="button primary" id="gpt-start" href="${first.url}">${action} ${arrow}</a><a class="button" href="${base}planner/">${icon("calendar")} My study plan</a></div>
 </div>
 <button type="button" class="say-hi" data-say="Guten Morgen" aria-label="Listen to Guten Morgen, good morning in German"><i>${icon("volume", 22)}</i><span><b lang="de">Guten Morgen!</b><small>Good morning!</small></span>${icon("sound", 24)}</button>
 </section>
 ${desk(study)}
 <section class="landing" id="gpt-journey"><div class="heading"><h2>Your learning path</h2><a href="${base}courses/">All courses ${arrow}</a></div>
 ${stageList(study)}
 ${current ? `<a class="today" href="${base}insights/"><b>${complete} of ${all.length} lessons complete</b>${meter(complete, all.length, "Lessons")} My progress ${arrow}</a>` : ""}
 </section>
 ${practiceLink()}
 <section class="landing" id="skills"><div class="heading"><h2>Practise a skill</h2><a href="${base}daily/">Daily practice ${arrow}</a></div><div class="toolgrid">${tools.map(([name, path, g, sub]) => `<a href="${path==="certification"?exams(activeLevel()):base+path+"/?level="+activeLevel()}"><i>${icon(g, 24)}</i><div><b>${name}</b><small>${path==="certification"&&activeLevel().startsWith("B")?"Practise "+activeLevel()+" exam modules":sub}</small></div></a>`).join("")}</div></section>
 <section class="city"><picture style="display:contents"><source type="image/avif" srcset="${base}assets/berlin-tram-sm.avif"><img src="${base}assets/berlin-tram-sm.webp" loading="lazy" width="790" height="527" alt="A yellow tram on a Berlin street"></picture><div><div class="kicker">German in context</div><h2>From the café to the classroom</h2><p>Explore 36 everyday topics. Listen to a conversation, learn the words you need, then practise responding.</p><a class="button primary" href="${base}domains/?level=${activeLevel()}">Explore topics ${arrow}</a></div></section>`;
  const root=$("#app"), landscape=root.querySelector(".landscape");
  if(landscape?.querySelector("img.scenery")){
    const firstView=frame.content.querySelector(".landscape");
    landscape.querySelector(".welcome").replaceWith(firstView.querySelector(".welcome"));
    firstView.remove();
    while(landscape.nextSibling)landscape.nextSibling.remove();
    root.append(frame.content);
  }else root.replaceChildren(frame.content);
}
