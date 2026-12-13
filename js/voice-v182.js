import { nativeWords } from "./native-word-index.js";
import {
  announce,
  playNativeClip,
  hasStudyClip,
  playStudyClip,
  stopStudyAudio,
} from "./study-audio.js";

export const voiceHelpText =
  "No German audio has been published for this item yet.";
export const letterSpeech = (letter) =>
  ({
    A: "Ah",
    B: "Beh",
    C: "Zeh",
    D: "Deh",
    E: "Eh",
    F: "Eff",
    G: "Geh",
    H: "Ha",
    I: "I",
    J: "Jott",
    K: "Kah",
    L: "Ell",
    M: "Emm",
    N: "Enn",
    O: "Oh",
    P: "Peh",
    Q: "Kuh",
    R: "Err",
    S: "Ess",
    T: "Teh",
    U: "Uh",
    V: "Fau",
    W: "Weh",
    X: "Iks",
    Y: "Ypsilon",
    Z: "Zett",
    Ä: "Ä",
    Ö: "Ö",
    Ü: "Ü",
    ß: "Eszett",
  })[letter] || letter;
export function stopGerman(keep) {
  stopStudyAudio();
  document.querySelectorAll("audio").forEach((a) => {
    if (a !== keep && !a.paused) a.pause();
  });
}
export function hasOnSiteClip(text, lang = "de") {
  const key = String(text ?? "").trim();
  return (
    (lang === "de" &&
      Object.hasOwn(nativeWords, key) &&
      Boolean(nativeWords[key]?.file) &&
      !nativeWords[key].external) ||
    hasStudyClip(key, lang)
  );
}
export function speakOnSite(text, lang, options = {}) {
  const {
    allowGenerated = true,
    onStatus: report = () => {},
    onDone = () => {},
  } = options;
  stopGerman();
  const onStatus = (msg, status) => {
    report(msg, status);
    announce(msg, status);
  };
  const key = String(text ?? "").trim();
  const clip =
    lang === "de" && Object.hasOwn(nativeWords, key) ? nativeWords[key] : null;
  if (clip?.file && !clip.external && /^[a-z0-9-]+\.mp3$/i.test(clip.file)) {
    return playNativeClip(clip.file, options);
  }
  if (allowGenerated && hasStudyClip(key, lang))
    return playStudyClip(key, lang, options);
  onStatus(
    lang === "en"
      ? "No English audio has been published for this item yet."
      : voiceHelpText,
    "unavailable",
  );
  onDone(false);
  return false;
}
export const speakGerman = (text, options = {}) =>
  speakOnSite(text, "de", options);
export function mountVoiceChoice(root) {
  if (!root) return () => {};
  const stop = root.querySelector("[data-voice-stop]"),
    out = root.querySelector("[data-voice-status]");
  if (stop)
    stop.onclick = () => {
      stopGerman();
      if (out) out.textContent = "Playback stopped.";
    };
  return () => {
    if (stop) stop.onclick = null;
  };
}
export function voicePanelHTML() {
  return '<section class="cp-panel voice-v191-panel" aria-label="Study audio"><h3>Study audio</h3><p>Audio plays directly from the academy where available. No device voice is needed. Some items are available as text only. Generated study clips are labeled during playback.</p><button type="button" class="cp-button secondary" data-voice-stop>Stop audio</button><p role="status" data-voice-status></p></section>';
}
export function bindVoicePlayers(root, tracks, { practice = false } = {}) {
  if (!root) return;
  const stop = () => {
    stopGerman();
    root.querySelectorAll("audio").forEach((a) => a.pause());
  };
  root.querySelectorAll("[data-device-track]").forEach((btn) => {
    btn.onclick = () => {
      const i = +btn.dataset.deviceTrack,
        t = tracks[i];
      if (!t) return;
      stop();
      const panel = btn.closest("[data-track-panel]"),
        out = panel?.querySelector("[data-track-status]");
      speakGerman(t.s, {
        slow: btn.dataset.speed === "slow",
        onStatus: (msg) => {
          if (out) out.textContent = msg;
        },
      });
    };
  });
  root.querySelectorAll("[data-stop-track]").forEach(
    (btn) =>
      (btn.onclick = () => {
        stop();
        const out = btn
          .closest("[data-track-panel]")
          ?.querySelector("[data-track-status]");
        if (out) out.textContent = "Playback stopped.";
      }),
  );
  root.querySelectorAll("audio").forEach((a) =>
    a.addEventListener("play", () => {
      stopGerman(a);
      root.querySelectorAll("audio").forEach((b) => {
        if (a !== b) b.pause();
      });
    }),
  );
}
