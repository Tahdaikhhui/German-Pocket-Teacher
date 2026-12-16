import { welcomeSky } from "./welcome-sky.js";
import { get, icon, message } from "./core.js";
import { playWelcomeClip, stopStudyAudio } from "./study-audio.js";

// Local civil time follows the device, including daylight saving and travel.
// "Gute Nacht" is a farewell in German, so welcome night owls instead.
const greetings = {
  morning: [
    "Guten Morgen!",
    "Jedes Wort ist ein Anfang.",
    "Good morning! Every word is a start.",
  ],
  day: ["Guten Tag!", "Du schaffst das.", "Good day! You can do this."],
  afternoon: [
    "Einen schönen Nachmittag!",
    "Kleine Schritte zählen.",
    "Good afternoon! Small steps count.",
  ],
  evening: [
    "Guten Abend!",
    "Jeder Satz bringt dich weiter.",
    "Good evening! Every sentence moves you forward.",
  ],
  night: [
    "Hallo, Nachteule!",
    "Lern in deinem Tempo.",
    "Hello, night owl! Learn at your own pace.",
  ],
};

function localPeriod() {
  const hour = new Date().getHours();
  if (hour < 5 || hour >= 22) return "night";
  if (hour < 11) return "morning";
  if (hour < 14) return "day";
  if (hour < 18) return "afternoon";
  return "evening";
}

function firstVisit() {
  // Without storage, stay tap-to-play rather than greeting on every reload.
  try {
    const key = "pocket2:welcome-seen";
    if (localStorage.getItem(key) !== null) return false;
    localStorage.setItem(key, "true");
    return true;
  } catch {
    return false;
  }
}

export function mountWelcome(hero) {
  const note = document.createElement("div");
  note.className = "welcome-note";
  const toggle = document.createElement("button");
  toggle.className = "greeting-toggle";
  toggle.type = "button";
  toggle.innerHTML = '<b lang="de"></b><span class="greeting-orb" aria-hidden="true"></span>';
  const card = document.createElement("button");
  card.id = "greeting-card";
  card.hidden = true;
  toggle.setAttribute("aria-controls", card.id);
  card.type = "button";
  card.className = "say-hi";
  card.innerHTML = `<span class="sky" aria-hidden="true"></span>
    <span class="greeting"><b lang="de"></b><span lang="de"></span><small></small></span>
    <i aria-hidden="true"></i>`;
  const art = card.querySelector(".sky");
  let period,
    active = false,
    pending = false,
    timer;

  function describeToggle() {
    const open = !card.hidden;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.title = open ? "Close greeting" : "Show full greeting";
    toggle.setAttribute("aria-label", greetings[period][0] + " " + toggle.title);
    toggle.querySelector("b").textContent = greetings[period][0];
    toggle.querySelector("b").hidden = open;
  }
  function setOpen(open) {
    if (!open && (active || pending)) stopStudyAudio();
    card.hidden = !open;
    describeToggle();
  }
  toggle.onclick = () => {
    refresh();
    setOpen(card.hidden);
  };
  note.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !card.hidden) {
      setOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });

  function showControl(playing) {
    active = playing;
    card.toggleAttribute("data-active", active);
    card.querySelector("i").innerHTML = icon(active ? "stop" : "play", 21);
    card.title = active ? "Stop greeting" : "Listen in German";
    card.setAttribute(
      "aria-label",
      [card.title, ...greetings[period]].join(" "),
    );
  }
  function refresh() {
    const next = localPeriod();
    if (period === next) return;
    if (active || pending) stopStudyAudio();
    period = next;
    note.dataset.period = card.dataset.period = period;
    describeToggle();
    art.innerHTML = welcomeSky(period);
    const [hello, line, translation] = greetings[period];
    card.querySelector("b").textContent = hello;
    card.querySelector("span[lang]").textContent = line;
    card.querySelector("small").textContent = translation;
    showControl(false);
  }
  function play(automatic) {
    pending = automatic;
    const ok = playWelcomeClip(period, {
      automatic,
      slow: get("slow", false),
      onStatus: (_, state) => {
        pending = false;
        showControl(["loading", "playing", "paused"].includes(state));
      },
    });
    if (!ok) {
      pending = false;
      if (!automatic) message("Audio is unavailable in this browser.");
    }
  }
  card.onclick = () => {
    refresh();
    if (active) stopStudyAudio();
    else play(false);
  };
  note.append(toggle, card);
  hero.append(note);

  let visited = false;
  function update() {
    clearTimeout(timer);
    if (document.hidden) {
      if (active || pending) stopStudyAudio();
      return;
    }
    refresh();
    if (!visited) {
      visited = true;
      // The audio engine handles the actual permission decision. An early
      // interaction while the module loads can itself enable browser audio.
      if (firstVisit() && !location.hash) play(true);
    }
    // Recheck at the next local minute even if the time zone changes in place.
    timer = setTimeout(update, 60000 - (Date.now() % 60000));
  }
  refresh();
  update();
  document.addEventListener("visibilitychange", update);
  window.addEventListener("focus", update);
  window.addEventListener("pageshow", update);
  window.addEventListener("pagehide", () => clearTimeout(timer));
}
