const fs = require("fs"),
  { chromium } = require("playwright"),
  root = "http://127.0.0.1:8321/German-Pocket-Teacher/";
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--no-sandbox"],
  });
  const p = await b.newPage();
  await p.goto(root + "listening/");
  const files = ["study-audio", "native-examples"].flatMap((dir) =>
    fs
      .readdirSync(require("path").join(__dirname, "../assets/") + "/" + dir)
      .filter((n) => n.endsWith(".mp3"))
      .map((n) => dir + "/" + n),
  );
  await p.exposeFunction("scanProgress", (n) => console.log("Decoded",n,"of",files.length));
  const report = await p.evaluate(
    async ({ root, files }) => {
      const url = (s) => root + "js/" + s + ".js";
      const { clips } = await import(url("study-audio-index")),
        { recordings } = await import(url("journey-clips")),
        { neuralClips } = await import(url("neural-audio-index")),
        { nativeWords } = await import(url("native-word-index"));
      const { prepareStudyClips, hasStudyClip } = await import(
        url("study-audio")
      );
      const {
        grade,
        answerKey,
        validateAttempt,
        durationMinutes,
        secondsRemaining,
      } = await import(root + "certification/mock/exam-model.js");
      // The source banks are 22.05 and 24 kHz. Scan at the higher source
      // rate, avoiding billions of upsampled values. The exam preflight
      // below and interactive playback tests still use the device rate.
      const ctx = new AudioContext({sampleRate:24000}),
        frame = Math.round(.02 * ctx.sampleRate),
        faults = [],
        cues = {};
      let ncues = 0,
        nfiles = 0,
        answers = 0,
        papers = 0,
        tracks = 0;
      const {pagesFetch} = await import(url("pages-data"));
      const usage = await (await pagesFetch(root + "data/usage31.json")).json();
      const maps = await Promise.all(
        ["core", "gym", "pattern", "domain", "dialogue"].map(async (k) => ({
          de: (await import(url("sound-" + k))).default,
          en: {},
        })),
      );
      const {retakes} = await import(url("clear-speech"));
      const revised = {de:{},en:{}};
      for (const [lang, table] of Object.entries(retakes)) {
        for (const [key, [reel,start,length,slowAt,slowLength]] of Object.entries(table)) {
          const cue=(at,len)=>["clear-"+lang+"-"+reel+".mp3",at/1000,len/1000];
          const normal=cue(start,length);
          revised[lang][key]=slowLength ? {normal,slow:cue(slowAt,slowLength)} : normal;
        }
      }
      maps.push(revised, (await import(url("speech-fixes"))).fixes);
      for (const group of ["topics","words"]) {
        const res = await pagesFetch(root+"data/audio-"+group+"-v1.json");
        if (!res.ok) throw Error("Missing "+group+" index");
        maps.push(await res.json());
      }
      const { extract, fitsCue, slower } = await import(url("speech-dsp"));
      const levels = [[], []];
      let peakOut = 0,
        rawOver = 0;
      function measure(data, i) {
        let total = 0,
          n = 0,
          peak = 0;
        for (let j = 0; j < data.length; j += frame) {
          let power = 0,
            k = j;
          for (; k < Math.min(j + frame, data.length); k += 3) {
            const v = data[k];
            power += v * v;
            peak = Math.max(peak, Math.abs(v));
          }
          if ((power / (k - j)) * 3 > 1e-5) {
            total += power;
            n += (k - j) / 3;
          }
        }
        if (!n || !Number.isFinite(total)) throw Error("No signal");
        levels[i].push(10 * Math.log10(total / n));
        if (!i && peak >= 1) rawOver++;
        if (i) peakOut = Math.max(peakOut, peak);
      }
      for (const table of [usage, clips, neuralClips, recordings, (await import(url("scene-clips"))).sceneClips, (await import(url("academy-clips"))).academyClips, ...maps])
        for (const lang of ["en", "de"])
          for (const [key, x] of Object.entries(table[lang]))
            for (const [name, offset, len] of Array.isArray(x)
              ? [x]
              : [x.normal, x.slow]) {
              (cues[name] ??= []).push([offset, len, key]);
              ncues++;
            }
      for (const file of Object.keys(cues))
        if (!files.includes("study-audio/" + file))
          faults.push(["missing", file]);
      for (const v of Object.values(nativeWords))
        if (
          v.file &&
          !v.external &&
          !files.includes("native-examples/" + v.file)
        )
          faults.push(["missing native", v.file]);
      const decode = async (file) => {
        const r = await fetch(root + "assets/" + file);
        const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
        nfiles++;
        if (nfiles % 100 === 0) await window.scanProgress(nfiles);
        const audio = buffer.getChannelData(0);
        for (const [off, len, key] of cues[file.split("/")[1]] || [
          [0, buffer.duration, file],
        ]) {
          if (!fitsCue(buffer, off, len))
            faults.push([
              file,
              "bounds",
              key.slice(0, 28),
              off,
              len,
              buffer.duration,
            ]);
          measure(
            audio.subarray(
              Math.round(off * buffer.sampleRate),
              Math.round((off + len) * buffer.sampleRate),
            ),
            0,
          );
          const balanced = extract(buffer, off, len);
          measure(balanced, 1);
          if (balanced[0] || balanced[balanced.length - 1])
            faults.push(["edge", file, key]);
          let peak = 0;
          for (
            let j = Math.floor(off * buffer.sampleRate);
            j < Math.min(audio.length, (off + len) * buffer.sampleRate);
            j += 6
          )
            peak = Math.max(peak, Math.abs(audio[j]));
          if (!(peak > 0.001)) faults.push(["quiet", file, key.slice(0, 42)]);
        }
      };
      const jobs = files.slice();
      await Promise.all(
        [1, 2, 3].map(async () => {
          while (jobs.length) {
            const f = jobs.shift();
            try {
              await decode(f);
            } catch (e) {
              faults.push([f, String(e)]);
            }
          }
        }),
      );
      await ctx.close();
      for (const l of ["A1", "A2"]) {
        const bank = await (
          await fetch(root + "data/exam-keys-" + l + ".json")
        ).json();
        for (let n = 1; n <= 50; n++) {
          const id = l.toLowerCase() + "-" + n;
          const m = await (
            await fetch(root + "data/exams/" + id + ".json")
          ).json();
          const key = answerKey(m),
            rows = bank.find((x) => x.n === n);
          if (
            !Object.keys(key).every((k) => key[k] === rows.keys[k]) ||
            grade(m, key).readingPoints !== 25 ||
            grade(m, key).listeningPoints !== 25 ||
            grade(m, {}).readingPoints !== 0 ||
            grade(m, {}).listeningPoints !== 0
          )
            faults.push(["key", id]);
          const duration = durationMinutes(l) * 60000,
            attempt = {
              version: 1,
              id,
              startedAt: 1000,
              deadline: 1000 + duration,
              status: "running",
              answers: key,
              writing: ["", ""],
            };
          if (
            !validateAttempt(attempt, m, id) ||
            secondsRemaining(attempt, 1001) !== duration / 1000 ||
            secondsRemaining(attempt, 1000 + duration) !== 0
          )
            faults.push(["timer", id]);
          const tracksHere = m.hoer_tracks.map((t) => t.s);
          if (!(await prepareStudyClips(tracksHere)))
            faults.push(["preflight", id]);
          papers++;
          answers += Object.keys(key).length;
          tracks += tracksHere.length;
        }
      }
      const { data } = await import(url("core"));
      const coverage = {};
      const count = (name, items, lang = "de") => {
        coverage[name] = [
          items.filter((x) => hasStudyClip(x, lang)).length,
          items.length,
        ];
      };
      const lex = (await data("lexicon.v2")).entries,
        lessons = (await data("lessons.v2")).units,
        f = await data("foundation-v16");
      count(
        "letters",
        f.letters.map((x) => "@letter/" + x.letter),
      );
      count(
        "numbers",
        f.numbers.map((x) => x.de),
      );
      count(
        "foundation",
        f.units.flatMap((u) => [
          u.listening.de,
          ...u.vocab.map((v) => v.de),
          ...u.examples.map((v) => v.de),
        ]),
      );
      count(
        "lesson passages",
        lessons.map((u) => u.reading.map((a) => a.de).join(" ")),
      );
      count(
        "vocabularyDE",
        lex.map((x) => x.audioText || x.de),
      );
      count(
        "vocabularyEN",
        lex.map((x) => x.en),
        "en",
      );
      count(
        "grammar",
        (await data("reference.v2")).grammar.map((g) => g.example),
      );
      count(
        "listening",
        (await data("listening-v10")).items.map((x) => x.de),
      );
      count(
        "reading",
        (await data("reading-v10")).items.map((x) => x.de),
      );
      count(
        "dictation",
        (await data("dictation-v13")).prompts.map((x) => x.de),
      );
      const input = Float32Array.from(
        { length: 44100 },
        (_, i) => 0.5 * Math.sin((2 * Math.PI * 220 * i) / 44100),
      );
      const slow = slower(input, 44100);
      const hertz =
        (slow.filter((x, i) => i > 0 && x >= 0 && slow[i - 1] < 0).length *
          44100) /
        slow.length;
      if (Math.abs(hertz - 220) > 2 || peakOut > 0.89)
        faults.push(["signal", hertz, peakOut]);
      const db = levels.map((v) => {
        v.sort((a, b) => a - b);
        return [0, 0.05, 0.5, 0.95, 1].map((x) =>
          Number(v[Math.floor(x * (v.length - 1))].toFixed(2)),
        );
      });
      for (const [name, [got, want]] of Object.entries(coverage))
        if (got !== want) faults.push(["coverage", name]);
      return {
        ncues,
        scanHz:ctx.sampleRate,
        nfiles,
        papers,
        tracks,
        answers,
        coverage,
        db,
        peakOut,
        rawOver,
        hertz,
        slowLength: slow.length / 44100,
        faults,
      };
    },
    { root, files },
  );
  console.log(JSON.stringify(report).slice(0, 1200));
  fs.writeFileSync("audio-scan.json", JSON.stringify(report, null, 1));
  if (report.faults.length) process.exitCode = 1;
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
