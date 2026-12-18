// Level speech per utterance, leaving silence between words intact. Input remains
// untouched so a slow replay never compounds the previous adjustment.
export function balance(input, rate) {
  const frame = Math.max(1, Math.round(0.02 * rate));
  let start = -1,
    end = 0,
    active = 0,
    total = 0;
  for (let i = 0; i < input.length; i += frame) {
    let energy = 0;
    const until = Math.min(input.length, i + frame);
    for (let j = i; j < until; j++) energy += input[j] * input[j];
    if (energy / (until - i) > 1e-5) {
      if (start < 0) start = i;
      end = until;
      total += energy;
      active += until - i;
    }
  }
  if (start < 0) throw Error("No speech signal");
  // Reserve the same short margins even for cues whose speech begins at
  // sample zero. Never take padding from the neighbouring word in a reel.
  const before = Math.round(0.1 * rate), after = Math.round(0.155 * rate);
  const lead = Math.max(0, before - start);
  const tail = Math.max(0, end + after - input.length);
  start = Math.max(0, start - before);
  end = Math.min(input.length, end + after);
  const gain = Math.min(
    2.82,
    Math.max(0.33, 0.116 / Math.sqrt(total / active)),
  );
  const n = end - start,
    out = new Float32Array(n + lead + tail);
  const fade = Math.max(1, Math.round(0.0015 * rate));
  for (let j = 0; j < n; j++) {
    let x = input[start + j] * gain;
    if (Math.abs(x) > 0.63)
      x = Math.sign(x) * (0.63 + 0.25 * Math.tanh((Math.abs(x) - 0.63) * 4));
    out[j + lead] = x * Math.min(1, j / fade, (n - 1 - j) / fade);
  }
  return out;
}

// Waveform similarity overlap-add. Reuse complete wave periods rather than
// lowering the sample rate. Compare at ~8 kHz to keep search cheap on phones.
export function slower(samples, hz, tempo = 0.8) {
  const hop = Math.round(hz * 0.024),
    radius = Math.round(hz * 0.009),
    stride = Math.max(1, Math.round(hz / 8000));
  if (samples.length < 3 * hop) return samples;
  const out = new Float32Array(Math.round(samples.length / tempo));
  out.set(samples.subarray(0, hop * 2));
  for (let pos = hop; pos + 2 * hop < out.length; pos += hop) {
    const center = Math.round(pos * tempo);
    const lo = Math.max(0, center - radius),
      hi = Math.min(samples.length - 2 * hop, center + radius);
    let best = Math.min(center, hi),
      top = -Infinity;
    const score = (p) => {
      let dot = 0,
        energy = 1e-8;
      for (let k = 0; k < hop; k += stride) {
        const a = samples[p + k],
          b = out[pos + k];
        dot += a * b;
        energy += a * a + b * b;
      }
      return (2 * dot) / energy - (0.015 * Math.abs(p - center)) / radius;
    };
    for (let p = lo; p <= hi; p += stride) {
      const s = score(p);
      if (s > top) {
        top = s;
        best = p;
      }
    }
    const rough = best;
    for (
      let p = Math.max(lo, rough - stride + 1);
      p < Math.min(hi + 1, rough + stride);
      p++
    ) {
      const s = score(p);
      if (s > top) {
        top = s;
        best = p;
      }
    }
    for (let k = 0; k < hop; k++) {
      const a = k / hop;
      out[pos + k] = (1 - a) * out[pos + k] + a * samples[best + k];
      out[pos + hop + k] = samples[best + hop + k];
    }
  }
  // Retain the last consonant and fade, even if the final frame is partial.
  const last = Math.floor((out.length - 1) / hop) * hop - hop;
  const from = samples.length - (out.length - last);
  for (let i = last; i < out.length; i++) {
    const w = Math.min(1, (i - last) / hop);
    out[i] = out[i] * (1 - w) + samples[from + i - last] * w;
  }
  return out;
}
// Only ease dense study prompts. Preserve the supplied rate for dedicated
// slow takes, timed tests and clips without a matching transcript.
export function practiceTempo(text, language, seconds) {
  if (!text || text.startsWith("@") || seconds <= 0) return 1;
  const words = text.match(/[\p{L}\p{M}\d]+/gu) || [];
  const letters = words.join("").length;
  const target = Math.max(
    language === "de" ? 0.43 : 0.37,
    letters / (language === "de" ? 16 : 15.5),
    words.length >= 3 ? words.length / 3.05 : 0
  );
  const tempo = seconds / target;
  return tempo >= .975 ? 1 : Math.max(.82, tempo);
}
// Allow one 20 ms analysis frame for decoder rounding. A valid MP3 header
// and a playable prefix do not imply the requested ending was downloaded.
export function fitsCue(buffer, start, length) {
  return Number.isFinite(start) && start >= 0 &&
    Number.isFinite(length) && length > 0 &&
    start + length <= buffer.duration + .02;
}
export function extract(
  buffer,
  start = 0,
  length = buffer.duration,
  slow = false,
  prompt = null,
) {
  const hz = buffer.sampleRate;
  if (!fitsCue(buffer, start, length)) throw Error("Invalid cue");
  const clean = balance(
    buffer
      .getChannelData(0)
      .subarray(Math.round(start * hz), Math.round((start + length) * hz)),
    hz,
  );
  const measured = (clean.length - Math.round(.1 * hz) - Math.round(.155 * hz)) / hz;
  const pace = prompt ? practiceTempo(prompt.text, prompt.language, measured) : 1;
  // Both rates start from the original samples. Never stretch twice.
  const tempo = slow ? Math.max(.70, pace * .8) : pace;
  return tempo === 1 ? clean : slower(clean, hz, tempo);
}
export function joinClips(parts, hz, pause = 0.115) {
  if (parts.length === 1) return parts[0];
  const gap = Math.round(pause * hz);
  const audio = new Float32Array(
    parts.reduce((n, a) => n + a.length + gap, -gap),
  );
  let pos = 0;
  for (const a of parts) {
    audio.set(a, pos);
    pos += a.length + gap;
  }
  return audio;
}
// A local, revocable PCM source for browsers where Web Audio output is blocked.
export function wavURL(data, hz) {
  const bytes = new ArrayBuffer(44 + data.length * 2),
    view = new DataView(bytes);
  const str = (p, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(p + i, s.charCodeAt(i));
  };
  const u32 = (p, n) => view.setUint32(p, n, true),
    u16 = (p, n) => view.setUint16(p, n, true);
  str(0, "RIFF");
  u32(4, 36 + data.length * 2);
  str(8, "WAVEfmt ");
  u32(16, 16);
  u16(20, 1);
  u16(22, 1);
  u32(24, hz);
  u32(28, hz * 2);
  u16(32, 2);
  u16(34, 16);
  str(36, "data");
  u32(40, data.length * 2);
  for (let i = 0; i < data.length; i++)
    view.setInt16(44 + i * 2, Math.round(data[i] * 32767), true);
  return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
}
