import { clips } from "./study-audio-index.js";
import { neuralClips } from "./neural-audio-index.js?v=pronunciation-dec12";

// The welcome page uses the small original phrase bank. Other surfaces also load
// the expanded lookup index. Audio bytes are fetched only on demand.
let extra = {};
const section = location.pathname
  .replace("/German-Pocket-Teacher/", "")
  .split("/")[0];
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
    extra = (await import("./journey-clips.js")).recordings;
  } catch {
    console.warn("Additional recordings unavailable");
  }
}
export function announce(text, status) {
  document.dispatchEvent(
    new CustomEvent("studyplay", { detail: { text, status } }),
  );
}
let context,
  player,
  generation = 0,
  current,
  statusSink;
const assetRoot = new URL("../assets/study-audio/", import.meta.url);
const Context = () => globalThis.AudioContext || globalThis.webkitAudioContext;
const neuralFor = (key, lang) =>
  Object.hasOwn(neuralClips[lang] || {}, key) ? neuralClips[lang][key] : null;
const cueFor = (text, lang, slow = false) => {
  const key = String(text ?? "").trim(),
    fresh = neuralFor(key, lang);
  if (fresh) return [...(slow ? fresh.slow : fresh.normal), 1];
  const more = extra[lang];
  if (more && Object.hasOwn(more, key)) return [...more[key], slow ? 0.82 : 1];
  const name =
    lang === "de" && ["@letter/I", "@letter/Ä", "@letter/Ü"].includes(key)
      ? key.slice(8)
      : key;
  const bank = clips[lang];
  return bank && Object.hasOwn(bank, name)
    ? [...bank[name], slow ? 0.82 : 1]
    : null;
};
export function hasNewStudyClip(text, lang = "de") {
  return Boolean(Context() && neuralFor(String(text ?? "").trim(), lang));
}
export function hasStudyClip(text, lang = "de") {
  return Boolean(Context() && cueFor(text, lang));
}
// Verify actual bundled media without playing or exposing the listening content.
export async function prepareStudyClips(texts, lang = "de") {
  const Ctx = Context(),
    cues = texts.map((text) => cueFor(text, lang));
  if (!Ctx || !cues.length || cues.some((cue) => !cue)) return false;
  let checker, timer;
  const controller = new AbortController();
  try {
    checker = new Ctx();
    const checks = Promise.all(
      [...new Set(cues.map(([file]) => file))].map(async (file) => {
        const response = await fetch(new URL(file, assetRoot), {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Study clip not available");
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
            Number.isFinite(offset) &&
            offset >= 0 &&
            Number.isFinite(length) &&
            length > 0 &&
            offset + length <= buffers.get(file).duration + 0.12,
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
export function stopStudyAudio() {
  generation++;
  if (player) {
    try {
      player.stop();
    } catch {}
    player = null;
  }
  if (statusSink) {
    const prior = statusSink;
    statusSink = null;
    prior("Playback stopped.", "stopped");
  }
  announce("", "stopped");
}
export function playStudyClip(
  text,
  lang,
  {
    slow = false,
    prepared = null,
    onStatus: output = () => {},
    onDone = () => {},
  } = {},
) {
  const cue = cueFor(text, lang, slow),
    Ctx = Context();
  if (!cue || !Ctx) return false;
  stopStudyAudio();
  const run = generation;
  const onStatus = (msg, status) => {
    if (
      statusSink === onStatus &&
      ["error", "done", "stopped"].includes(status)
    )
      statusSink = null;
    output(msg, status);
    announce(msg, status);
  };
  statusSink = onStatus;
  document.querySelectorAll("audio").forEach((a) => a.pause());
  const fail = () => {
    if (generation === run) {
      onStatus(
        "Study audio could not play. Tap Play again or read the transcript.",
        "error",
      );
      onDone(false);
    }
  };
  try {
    context ??= new Ctx();
    const ready =
      context.state === "running" ? Promise.resolve() : context.resume();
    const [file, offset, duration, rate] = cue;
    const checked = prepared?.get(file);
    if (!checked && current?.file !== file) {
      const data = fetch(new URL(file, assetRoot))
        .then((r) => {
          if (!r.ok) throw Error("Audio file unavailable");
          return r.arrayBuffer();
        })
        .then((b) => context.decodeAudioData(b));
      current = { file, data };
      data.catch(() => {
        if (current?.data === data) current = undefined;
      });
    }
    onStatus(
      "Loading generated " +
        (lang === "de" ? "German" : "English") +
        " study audio…",
      "loading",
    );
    const expiry = setTimeout(() => {
      if (generation === run) {
        if (context.state === "suspended") {
          onStatus(
            "Audio output is paused. Check browser playback permissions and your audio device, then try again.",
            "error",
          );
          onDone(false);
        } else fail();
        stopStudyAudio();
      }
    }, 8000);
    Promise.all([ready, checked ?? current.data])
      .then(([, buffer]) => {
        clearTimeout(expiry);
        if (generation !== run) return;
        if (
          offset < 0 ||
          duration <= 0 ||
          offset + duration > buffer.duration + 0.12
        )
          throw Error("Invalid audio cue");
        const src = context.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = rate;
        src.connect(context.destination);
        player = src;
        src.onended = () => {
          if (generation !== run) return;
          player = null;
          onStatus("Playback finished.", "done");
          onDone(true);
        };
        src.start(0, offset, Math.min(duration, buffer.duration - offset));
        onStatus(
          "Playing generated " +
            (lang === "de" ? "German" : "English") +
            " study audio.",
          "playing",
        );
      })
      .catch(() => {
        clearTimeout(expiry);
        fail();
      });
    return true;
  } catch {
    fail();
    return false;
  }
}
