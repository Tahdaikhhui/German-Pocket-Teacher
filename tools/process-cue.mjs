// Pipe one mono float32 source cut through the same playback DSP as the site.
import { extract } from "../js/speech-dsp.js";
import { readFileSync } from "node:fs";
const bytes = readFileSync(0);
const channel = new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
const sampleRate = Number(process.argv[2]);
const buffer = { sampleRate, duration: channel.length/sampleRate, getChannelData: () => channel };
const cut = extract(buffer,0,buffer.duration,process.argv[3]==="yes");
process.stdout.write(Buffer.from(cut.buffer,cut.byteOffset,cut.byteLength));
