// Explicit gzip payloads avoid transferring uncompressed curriculum bundles.
const packed = new Set([
  "audio-topics-v1",
  "audio-words-v1",
  "topic-cards-v1",
  "word-cues-v1",
  "speech-map",
  "usage31",
  "certification-mocks",
  "domains-v11",
  "domains-v12",
  "domains-v13",
  "domains-v14",
  "gym-A1",
  "gym-A2",
  "gym-B1",
  "gym-B2",
  "lessons.v2",
  "lexicon.v2",
  "patterns-v10",
  "reference.v2",
  "voice.v2",
]);
export async function pagesFetch(url, options) {
  const name = /\/data\/([^/]+)\.json$/.exec(String(url))?.[1];
  if (!packed.has(name)) return fetch(url, options);
  if (typeof DecompressionStream !== "function")
    throw new Error(
      "Please update your browser to load the academy curriculum.",
    );
  const response = await fetch(
    String(url) +
      ".gz" +
      (["gym-A1","gym-A2","gym-B1","gym-B2","lexicon.v2", "speech-map", "lessons.v2", "domains-v14"].includes(name)
        ? "?v=academy31"
        : ""),
    options,
  );
  if (!response.ok) return response;
  // Some static hosts already decode .gz responses based on Content-Encoding.
  const bytes = new Uint8Array(await response.arrayBuffer());
  const body =
    bytes[0] === 31 && bytes[1] === 139
      ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
      : bytes;
  return new Response(body, {
    headers: { "Content-Type": "application/json" },
  });
}

// The deck page starts this download while its large card pack is in flight.
// Share the same result (including a failed attempt) with the player. A
// separate HTML preload can cause a third request after a failure in WebKit.
const speechBanks = new Map();
export function loadSpeechBank(bank) {
  if (!speechBanks.has(bank)) speechBanks.set(bank, fetchSpeechBank(bank));
  return speechBanks.get(bank);
}
async function fetchSpeechBank(bank) {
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
        return entries;
      } catch {
        if (controller.signal.aborted) break;
      }
    }
    console.warn("Additional examples unavailable for this visit.");
  } finally {
    clearTimeout(timer);
  }
}
