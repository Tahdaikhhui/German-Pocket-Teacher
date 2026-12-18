const { chromium } = require("playwright"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--no-sandbox"],
  });
  let results = {},
    issues = {},
    pages = process.argv.slice(2);
  if (!pages.length)
    pages = [
      "",
      "academy/","academy/?lab=b2-lab-5","academy/?start=1","academy/?review=1","courses/", "scenarios/", "scenarios/?id=rail-change", "scenarios/?id=reception",
      "scenarios/?mode=talk", "scenarios/?talk=breakfast", "scenarios/?talk=deadline",
      "pre-a1/",
      "pre-a1/?unit=start-01",
      "courses/C2/", "courses/C2/?lesson=1", "courses/C2/?lesson=12&step=listen", "courses/C2/?lesson=16&step=respond", "courses/C2/?lesson=16&step=speak", "courses/C2/?lesson=8&step=phrases", "courses/C2/?practice=phrases",
      "courses/B1/",
      "courses/C1/", "courses/C1/?lesson=1", "courses/C1/?lesson=5&step=listen",
      "courses/C1/?lesson=40&step=respond", "courses/C1/?practice=phrases", "courses/B2/?workshop=all",
      "lessons/A1-01/",
      "library/",
      "grammar/",
      "reading/",
      "writing/",
      "listening/", "listening/?level=A1&coach=1", "listening/?level=B2&coach=1",
      "speaking/",
      "skills/",
      "domains/",
      "practice/?card=v1",
      "practice/",
      "practice/?card=v175&task=reverse",
      "practice/?task=gap",
      "review/?level=B1",
      "planner/",
      "resources/",
      "insights/",
      "certification/",
      "certification/mock/?level=A1&test=1",
      "certification/dashboard/",
      "certification/academy/?level=A2",
      "review/",
      "exams/",
      "sentences/",
      "daily/",
      "mission/",
      "notebook/",
      "sounds/",
      "dictation/",
      "gym/",
      "patterns/",
    ];
  const root =
    process.env.ACADEMY_URL || "http://127.0.0.1:8321/German-Pocket-Teacher/";
  await Promise.all(
    [1, 2, 3].map(async () => {
      const p = await b.newPage();
      await p.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
      while (pages.length) {
        const path = pages.shift();
        await p.goto(root + path);
        // The shared shell restores its saved theme during startup. Wait for
        // the actual deck before setting the two themes for the audit.
        if (/^(review|practice)\//.test(path)) {
          await p.waitForSelector(path.startsWith("review/") ? "#atlasReveal" : "#reveal");
        }
        await p.waitForTimeout(230);
        let broken = await p.evaluate(() =>
          [...document.links]
            .filter(
              (l) =>
                l.origin === location.origin &&
                !l.pathname.startsWith("/German-Pocket-Teacher/"),
            )
            .map((a) => a.href),
        );
        if (broken.length) console.log("broken", path, broken.slice(0, 5));
        if (await p.locator("details.v10-study").count())
          await p
            .locator("details.v10-study")
            .first()
            .evaluate((e) => (e.open = true));
        for (const dark of [false, true]) {
          const id = path + "-" + dark;
          const v = await p.evaluate(async (dark) => {
            document.documentElement.dataset.theme = dark ? "dark" : "light";
            await document.fonts.ready;
            await new Promise((resolve) => setTimeout(resolve, 360));
            return (
              await axe.run({
                runOnly: {
                  type: "tag",
                  values: [
                    "wcag2a",
                    "wcag2aa",
                    "wcag21a",
                    "wcag21aa",
                    "wcag22aa",
                  ],
                },
              })
            ).violations.map((x) => [
              x.id,
              x.nodes.length,
              x.nodes
                .slice(0, 3)
                .map((y) => [
                  y.target.join(" "),
                  y.failureSummary.slice(0, 200),
                ]),
            ]);
          }, dark);
          results[id] = v;
          for (let [k, n, d] of v) {
            (issues[k] ??= []).push([id, n, d[0]]);
          }
        }
      }
    }),
  );
  fs.writeFileSync("axe.json", JSON.stringify(results, null, 1));
  console.log("pages", Object.keys(results).length);
  for (const [k, r] of Object.entries(issues))
    console.log(k, r.length, r.slice(0, 3));
  if (Object.keys(issues).length) process.exitCode = 1;
  await b.close();
})();
