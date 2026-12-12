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
      const ctx = new AudioContext(),
        faults = [],
        cues = {};
      let ncues = 0,
        nfiles = 0,
        answers = 0,
        papers = 0,
        tracks = 0;
      for (const table of [clips, neuralClips, recordings])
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
        const audio = buffer.getChannelData(0);
        for (const [off, len, key] of cues[file.split("/")[1]] || [
          [0, buffer.duration, file],
        ]) {
          if (off < 0 || len <= 0 || off + len > buffer.duration + 0.12)
            faults.push([
              file,
              "bounds",
              key.slice(0, 28),
              off,
              len,
              buffer.duration,
            ]);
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
      return { ncues, nfiles, papers, tracks, answers, coverage, faults };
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
