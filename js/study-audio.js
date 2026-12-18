import { pagesFetch } from "./pages-data.js";
// The two flashcard pages supply compact indexes through their import maps.
import * as index from "./study-audio-index.js";
const {clips,pack}=index;
import { neuralClips } from "./neural-audio-index.js?v=verified-slow-dec13";

// The welcome page uses the small original phrase bank. Other surfaces also load
// the expanded lookup index. Only the first welcome can play automatically.
import { extract, fitsCue, joinClips, wavURL } from "./speech-dsp.js?v=clarity2";
let retakes, fixes, supplemental;
let scenes = {},
  extra = {},
  studio = {};
const section = location.pathname
  .replace("/German-Pocket-Teacher/", "")
  .split("/")[0];
export function announce(text, status, inline = false) {
  document.dispatchEvent(
    new CustomEvent("studyplay", { detail: { text, status, inline } }),
  );
}
let context,
  active = null;
const root = new URL("../assets/study-audio/", import.meta.url);
const Context = () => globalThis.AudioContext || globalThis.webkitAudioContext;
const lookup = (obj, k) => (obj && Object.hasOwn(obj, k) ? obj[k] : null);
const neuralFor = (k, l) => lookup(neuralClips[l], k);
function direct(key, lang, slow) {
  const correction = lookup(fixes?.[lang], key);
  if (correction) return [...correction, slow];
  const replacement = lookup(retakes?.[lang], key);
  if (replacement) {
    const [reel, start, length, slowAt, slowLength] = replacement;
    const alternate = slow && slowLength > 0;
    return [`clear-${lang}-${reel}.mp3`, (alternate ? slowAt : start) / 1000,
      (alternate ? slowLength : length) / 1000, slow && !alternate];
  }
  // Letter names have independent, previously reviewed Normal and Slow takes.
  // Keep the bundled alphabet as the fallback when a pair is not available.
  if (lang === "de" && key.startsWith("@letter/")) {
    const letter = neuralFor(key, lang);
    if (letter?.normal && letter?.slow)
      return [...(slow ? letter.slow : letter.normal), false];
  }
  const scene = lookup(scenes[lang], key);
  if (scene) return [...scene, slow];
  const current = lang === "de" && lookup(studio, key);
  if (current) return [...current, slow];
  const neural = neuralFor(key, lang);
  if (neural) return [...(slow ? neural.slow : neural.normal), false];
  const name =
    lang === "de" && ["@letter/I", "@letter/Ä", "@letter/Ü"].includes(key)
      ? key.slice(8)
      : key;
  const clip = lookup(extra[lang], key) || lookup(clips[lang], name)
    || lookup(supplemental?.[lang], key);
  return clip ? [...clip, slow] : null;
}
// Keep the exact words that belong to each cue. The tempo calculation must
// measure the quoted words and the introductory phrase independently.
function segments(key, lang) {
  const quote = lang === "de"
    ? key.match(/^([^„]+:) „([^“]+)“$/u)
    : key.match(/^([^“]+:) “([^”]+)”$/u);
  if (quote) return [quote[1], quote[2]];
  if (["domains", "sentences", "mission", "review", "daily"].includes(section)) {
    const pair = key.split(/(?<=[.!?]) +/u);
    if (pair.length === 2) return pair;
  }
  if (lang === "de" && key.includes(", und ")) {
    const w = key.indexOf(", und ");
    return [key.slice(0, w) + ".", key.slice(w + 2)];
  }
  return null;
}
export function resolveAudio(text, lang = "de", slow = false) {
  const key = String(text ?? "").normalize("NFC").trim();
  const one = direct(key, lang, slow);
  if (one) return [one];
  const parts = segments(key, lang);
  if (!parts) return null;
  const cues = parts.map(part => direct(part, lang, slow));
  return cues.every(Boolean) ? cues : null;
}
export function hasNewStudyClip(text, lang = "de") {
  return Boolean(Context() && neuralFor(String(text ?? "").trim(), lang));
}
export function hasStudyClip(text, lang = "de") {
  return Boolean(Context() && resolveAudio(text, lang));
}

// Check the selected portion, not just a valid MP3 container or another
// speaking segment in the same file. Match the player's signal threshold.
function usableCue(buffer, offset, length) {
  if (!fitsCue(buffer, offset, length)) return false;
  const data = buffer.getChannelData(0), hz = buffer.sampleRate;
  const end = Math.min(data.length, Math.round((offset + length) * hz));
  const frame = Math.max(1, Math.round(hz * 0.02));
  for (let i = Math.round(offset * hz); i < end; i += frame) {
    let energy = 0;
    const stop = Math.min(i + frame, end);
    for (let j = i; j < stop; j++) energy += data[j] * data[j];
    if (energy / (stop - i) > 1e-5) return true;
  }
  return false;
}

// Verify actual bundled media without playing or exposing the listening content.
export async function prepareStudyClips(
  texts,
  lang = "de",
  { slow = false, prepared } = {},
) {
  const Ctx = Context(),
    passages = texts.map((text) => resolveAudio(text, lang, slow));
  if (!Ctx || !passages.length || passages.some((parts) => !parts?.length))
    return false;
  // A stitched passage can span several files. Validate every part and retain
  // every decoded buffer so no later network fetch is needed to finish it.
  const cues = passages.flat();
  let checker, timer;
  const controller = new AbortController();
  try {
    checker = new Ctx();
    const checks = Promise.all(
      [...new Set(cues.map(([file]) => file))].map(async (file) => {
        if (prepared?.has(file)) return [file, prepared.get(file)];
        const response = await fetch(new URL(file, root), {
          signal: controller.signal,
        });
        if (!response.ok || response.status === 206) throw new Error("Study clip not available");
        return [
          file,
          await checker.decodeAudioData(await response.arrayBuffer()),
        ];
      }),
    )
      .then((rows) => {
        const buffers = new Map(rows);
        return cues.every(
          ([file, offset, length]) =>
            usableCue(buffers.get(file), offset, length),
        )
          ? buffers
          : null;
      })
      .catch(() => false);
    return await Promise.race([
      checks,
      new Promise((resolve) => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(false);
        }, 7500);
      }),
    ]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    controller.abort();
    if (checker && checker.state !== "closed")
      void checker.close().catch(() => {});
  }
}
export async function checkStudyClips(texts, lang = "de") {
  return Boolean(await prepareStudyClips(texts, lang));
}
// Only retain a small collection of decoded audio. No learner recordings are cached.
const cache = new Map();
function remember(key, value) {
  cache.delete(key);
  cache.set(key, value);
  let bytes = 0;
  for (const [file, b] of [...cache].reverse()) {
    bytes += b.length * b.numberOfChannels * 4;
    if (
      bytes > 28 * 1024 * 1024 ||
      (cache.size > 6 && file === cache.keys().next().value)
    )
      cache.delete(file);
  }
  return value;
}
async function readFile(file, session, prepared) {
  if (prepared?.has(file)) return prepared.get(file);
  if (cache.has(file)) return remember(file, cache.get(file));
  const r = await fetch(new URL(file, root), { signal: session.abort.signal });
  if (!r.ok || r.status === 206) throw Error("Unavailable audio");
  const decoded = await context.decodeAudioData(await r.arrayBuffer());
  return remember(file, decoded);
}
function disconnect(s) {
  if (s.source) {
    s.source.onended = null;
    try {
      s.source.stop();
    } catch {}
    s.source.disconnect();
    s.source = null;
  }
  if (s.media) {
    s.media.onended = null;
    s.media.onerror = null;
    s.media.pause();
    s.media.removeAttribute("src");
    s.media.load();
    s.media = null;
  }
  if (s.url) {
    URL.revokeObjectURL(s.url);
    s.url = null;
  }
}
function finish(s, state, reason) {
  if (active !== s) return;
  active = null;
  clearTimeout(s.timeout);
  clearInterval(s.watch);
  s.abort.abort();
  disconnect(s);
  s.send(reason, state);
  if (state !== "stopped") s.done(state === "done");
}
export function stopStudyAudio() {
  if (active) finish(active, "stopped", "Playback stopped.");
  else announce("", "stopped");
}
function elapsed(s) {
  if (s.media) return s.media.currentTime;
  if (!s.source) return s.offset;
  return Math.min(
    s.duration,
    s.offset + Math.max(0, context.currentTime - s.when),
  );
}
// Called in the Start button's user gesture. File decoding alone cannot
// establish that the audio clock will run. Never play an exam cue here.
export async function outputReady() {
  let probe;
  try {
    const Ctx = Context();
    if (!Ctx) return false;
    if (!context || context.state === "closed") context = new Ctx();
    const c = context;
    const before = c.currentTime;
    // Some engines leave an idle graph sleeping even after resume(). Give
    // it a short, silent source in the click gesture, without playing a cue.
    probe = c.createBufferSource();
    probe.buffer = c.createBuffer(
      1,
      Math.ceil(c.sampleRate / 10),
      c.sampleRate,
    );
    probe.connect(c.destination);
    probe.start();
    if (c.state !== "running") void c.resume().catch(() => {});
    // Allow cold devices time to wake up, but never accept a stalled clock.
    for (let i = 0; i < 50; i++) {
      await new Promise((r) => setTimeout(r, 50));
      if (c.state === "running" && c.currentTime > before) return true;
      if (c.state === "closed") return false;
    }
    return false;
  } catch {
    return false;
  } finally {
    if (probe) {
      try {
        probe.stop();
      } catch {}
      probe.disconnect();
    }
  }
}
export function position() {
  if (!active?.duration) return null;
  return {
    time: elapsed(active),
    duration: active.duration,
    paused: active.paused,
  };
}
function startSource(s) {
  if (active !== s) return;
  const node = context.createBufferSource();
  s.source = node;
  node.buffer = s.buffer;
  node.connect(context.destination);
  node.onended = () => {
    if (s.source === node) finish(s, "done", "Playback finished.");
  };
  s.when = context.currentTime;
  node.start(0, s.offset);
  clearTimeout(s.timeout);
  s.send(s.label, "playing");
}
const pausedError =
  "Audio output is paused. Check browser playback permissions and your audio device, then try again.";
function fail(s) {
  finish(
    s,
    "error",
    context?.state === "suspended"
      ? pausedError
      : "Audio could not load. Check your connection and try Play again.",
  );
}
function fallback(s, samples, hz) {
  if (active !== s) return;
  // Some browsers allow HTML media even when the Web Audio device stays suspended.
  const a = new Audio();
  s.media = a;
  s.url = wavURL(samples, hz);
  a.src = s.url;
  a.onended = () => {
    if (active !== s) return;
    if (!s.confirmed) s.send(s.label, "playing");
    finish(s, "done", "Playback finished.");
  };
  a.onerror = () => fail(s);
  a.onplaying = () => {
    if (active !== s) return;
    // "playing" can fire on a stalled output device before time advances.
    s.last = elapsed(s);
    s.stalls = 0;
    clearInterval(s.watch);
    s.watch = setInterval(() => {
      if (active !== s || s.paused) return;
      const t = elapsed(s);
      if (t > s.last + 0.005) {
        if (!s.confirmed) {
          clearTimeout(s.timeout);
          s.confirmed = true;
          s.send(s.label, "playing");
        }
        s.stalls = 0;
      } else if (++s.stalls >= 12) fail(s);
      s.last = t;
    }, 200);
  };
  a.play().catch(() => fail(s));
}
export function pauseOrResume() {
  const s = active;
  if (!s?.duration) return;
  if (s.paused) {
    s.paused = false;
    if (s.media) {
      s.confirmed = false;
      s.media.play().catch(() => fail(s));
    } else {
      context.resume().catch(() => fail(s));
      startSource(s);
    }
  } else {
    s.offset = elapsed(s);
    s.paused = true;
    if (s.media) s.media.pause();
    else disconnect(s);
    s.send("Playback paused.", "paused");
  }
}
export function seek(seconds) {
  const s = active;
  if (!s?.duration || !Number.isFinite(seconds)) return;
  s.offset = Math.max(0, Math.min(seconds, s.duration - 0.01));
  if (s.media) s.media.currentTime = s.offset;
  else if (!s.paused) {
    disconnect(s);
    startSource(s);
  }
}
function play(cues, lang, options, human = false) {
  const Ctx = Context();
  if (!cues || !Ctx) return false;
  stopStudyAudio();
  document.querySelectorAll("audio").forEach((a) => a.pause());
  const desc = human
    ? "a human recording"
    : "generated " + (lang === "de" ? "German" : "English") + " study audio";
  const s = (active = {
    send: (message, state) => {
      options.onStatus?.(message, state);
      announce(message, state, options.inline);
    },
    done: options.onDone || (() => {}),
    abort: new AbortController(),
    label: "Playing " + desc + ".",
    offset: 0,
    paused: false,
  });
  // A blocked welcome is a normal first visit. Leave the play button ready
  // without showing an error, requesting a fallback or waiting for a click.
  const cancelWelcome = () => finish(s, "stopped", "");
  const failed = options.automatic ? cancelWelcome : () => fail(s);
  if (!options.automatic) s.send("Loading " + desc + "…", "loading");
  s.timeout = setTimeout(failed, options.automatic ? 3000 : 12000);
  try {
    if (!context || context.state === "closed") context = new Ctx();
    const unlocked =
      context.state === "running"
        ? Promise.resolve(true)
        : Promise.race([
            context
              .resume()
              .then(() => context.state === "running")
              .catch(() => false),
            new Promise((r) => setTimeout(() => r(false), options.automatic ? 200 : 1050)),
          ]);
    if (options.automatic) unlocked.then(ok => {
      if (!ok) cancelWelcome();
    });
    const files = new Map();
    for (const [f] of cues)
      if (!files.has(f)) files.set(f, readFile(f, s, options.prepared));
    const raw = Promise.all(
      cues.map(async ([f, start, len, stretch], i) => {
        const buf = await files.get(f);
        if (active !== s) return;
        const text = options.prompts?.[i];
        const prompt = text && (!options.slow || stretch) && !f.startsWith("clear-")
          ? {text, language: lang} : null;
        try {
          return {
            samples: extract(buf, start, len, stretch, prompt),
            hz: buf.sampleRate,
          };
        } catch (error) {
          // Retrying a silent or truncated cue must fetch a clean copy.
          if (cache.get(f) === buf) cache.delete(f);
          throw error;
        }
      }),
    );
    Promise.all([unlocked, raw])
      .then(([ok, parts]) => {
        if (active !== s) return;
        const hz = parts[0].hz,
          samples = joinClips(
            parts.map((x) => x.samples),
            hz,
            options.separate ? 0.42 : 0.115,
          );
        s.duration = samples.length / hz;
        if (!ok && context.state !== "running") {
          if (options.automatic) return cancelWelcome();
          fallback(s, samples, hz);
          return;
        }
        s.buffer = context.createBuffer(1, samples.length, hz);
        s.buffer.copyToChannel(samples, 0);
        startSource(s);
      })
      .catch(failed);
  } catch {
    failed();
  }
  return true;
}
export function playStudyClip(text, lang = "de", options = {}) {
  let cues = resolveAudio(text, lang, !!options.slow);
  // A separate slow take can fail while the normal recording is buffered.
  // Stretch the original with the existing pitch-preserving path, even offline.
  if (options.slow && options.prepared && cues?.some(([f]) => !options.prepared.has(f))) {
    const normal = resolveAudio(text, lang);
    if (normal?.every(([f]) => options.prepared.has(f)))
      cues = normal.map(([file, start, len]) => [file, start, len, true]);
  }
  const prompts = section === "certification" || section === "exams"
    ? null : (cues?.length === 1 ? [text] : segments(text.normalize("NFC").trim(), lang));
  return play(cues, lang, {
    ...options,
    prompts: prompts?.length === cues?.length ? prompts : null,
    separate: /[.!?] /.test(text),
  });
}
export function playWelcomeClip(period, options) {
  if (!/^(morning|day|afternoon|evening|night)$/.test(period)) return false;
  // The greeting already has its own play/stop button.
  return play([[`welcome-${period}.mp3`, 0, undefined, options.slow]], "de", {
    ...options,
    inline: true,
  });
}
export function playSeminar(clip, options = {}) {
  if (!/^seminar-\d{2}\.mp3$/.test(clip)) return false;
  return play([[clip, 0, undefined, !!options.slow]], "de", options);
}
export function playNativeClip(file, options = {}) {
  if (!/^[a-z0-9-]+\.mp3$/i.test(file)) return false;
  return play(
    [["../native-examples/" + file, 0, undefined, !!options.slow]],
    "de",
    options,
    true,
  );
}
// Multiple page entry modules can share this module graph. Initialize every
// player binding first, then make the same readiness promise available to all.
async function loadIndexes() {
  if(pack){
    ({scenes,extra,studio}=pack.audio);
    return;
  }
  if (
    section &&
    ![
      "index.html",
      "courses",
      "resources",
      "about",
      "privacy",
      "terms",
      "planner",
      "insights",
      "method",
      "contact",
      "plus",
      "sitemap",
    ].includes(section)
  ) {
    try {
      if (section === "scenarios")
        scenes = (await import("./scene-clips.js?v=academy31")).sceneClips;
      if (["academy","reading","gym","library","practice","review","notebook","mastery"].includes(section))
        scenes = await import("./academy-clips.js?v=academy31").then(m=>m.academyClips).catch(()=>({}));
      const tables = [];
      if (
        ["sentences", "domains", "mission", "review", "daily"].includes(section)
      )
        tables.push("domain");
      if (["gym", "daily", "review"].includes(section)) tables.push("gym");
      if (["patterns", "review"].includes(section)) tables.push("pattern");
      if (section === "certification") tables.push("dialogue");
      const [old, examples, ...fresh] = await Promise.all([
        pagesFetch("/German-Pocket-Teacher/data/speech-map.json")
          .then((r) => {
            if (!r.ok) throw Error();
            return r.json();
          })
          .then((map) => {
            if (!map.core || !map.recordings) throw Error();
            return map;
          })
          .catch(async () => {
            const [index, sound] = await Promise.all([
              import("./journey-clips.js").catch(() => null),
              import("./sound-core.js").catch(() => null),
            ]);
            return { recordings: index?.recordings, core: sound?.default };
          }),
        ["library","gym","practice"].includes(section)
          ? pagesFetch("/German-Pocket-Teacher/data/usage31.json")
              .then(r=>r.ok?r.json():{}).catch(()=>({}))
          : {},
        ...tables.map((t) =>
          import("./sound-" + t + ".js?v=academy31").catch(() => null),
        ),
      ]);
      for (const lang of ["de","en"]) {
        if (examples[lang]) scenes[lang] = {...examples[lang], ...scenes[lang]};
      }
      extra = old?.recordings || {};
      studio = Object.assign(
        {},
        old.core,
        ...fresh.map((t) => t?.default || {}),
      );
      if (!old.core || !old.recordings || fresh.includes(null))
        console.warn("Some audio indexes could not load.");
    } catch {
      console.warn("Additional recordings unavailable");
    }
  }
}
// The original indexes remain usable when the supplemental file is absent
// from an older offline cache. The homepage welcome has its own audio.
async function loadRetakes() {
  if (!section || ["index.html","resources","privacy","terms","about","contact","planner","insights","sitemap"].includes(section)) return;
  try {
    retakes = (await import("./clear-speech.js?v=1")).retakes;
  } catch {
    console.warn("Using the original speech indexes for this visit.");
  }
}
// Fetch only the relevant additions alongside the deck. The original compact
// indexes remain usable if the optional bundle is absent in an older cache.
async function loadSupplement() {
  const bank = section === "review"
    ? "topics" : ["practice","library","gym"].includes(section) ? "words" : null;
  if (!bank) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    // Retry a transient outage or a damaged cached payload once, within
    // the original time budget. Older exports may legitimately lack a bank.
    for (const cache of ["default", "reload"]) {
      try {
        const response = await pagesFetch("/German-Pocket-Teacher/data/audio-" + bank + "-v1.json", {
          signal: controller.signal, cache,
        });
        if (response.status === 404) break;
        if (!response.ok) continue;
        const entries = await response.json();
        if (!entries?.de || !entries.en) continue;
        supplemental = entries;
        return;
      } catch {
        if (controller.signal.aborted) break;
      }
    }
    console.warn("Additional examples unavailable for this visit.");
  } finally {
    clearTimeout(timer);
  }
}
async function loadFixes() {
  if (!section || ["index.html","certification","exams","resources","privacy","terms","about","contact","planner","insights","sitemap"].includes(section)) return;
  try {
    ({fixes} = await import("./speech-fixes.js?v=4"));
  } catch {
    console.warn("Using the previous pronunciation recordings for this visit.");
  }
}
export const audioReady = Promise.all([loadIndexes(),loadRetakes(),loadSupplement(),loadFixes()]);
await audioReady;
