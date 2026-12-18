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
