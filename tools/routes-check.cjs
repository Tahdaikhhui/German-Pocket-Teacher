const fs = require("fs"),
  { chromium } = require("playwright"),
  root = "http://127.0.0.1:8321/German-Pocket-Teacher/";
const routes = fs
  .readdirSync(require("path").join(__dirname, ".."), { recursive: true })
  .filter((p) => p.endsWith(".html"))
  .map((p) => p.replace(/index.html$/, ""));
const more = [
 "academy/?review=1","academy/?start=1",...require("../data/academy.json").modules.map(m=>"academy/?lab="+m.id),
  ...require("../data/scenarios.json").flatMap(u=>[1,2].map(n=>"scenarios/?id="+u.id+"&round="+n)),
  "pre-a1/?lab=alphabet",
  "pre-a1/?lab=numbers",
  ...require("../data/foundation-v16.json").units.map(
    (u) => "pre-a1/?unit=" + u.id,
  ),
  "certification/mock/?level=A2&test=1",
  "certification/mock/?level=A1&test=5&mode=practice",
  "library/?q=Haus",
  "practice/?card=v1",
  ...["A1", "A2", "B1", "B2"].flatMap((level) =>
    [
      "listening",
      "reading",
      "writing",
      "speaking",
      "grammar",
      "domains",
      "skills",
      "gym",
      "exams",
      "academy",
    ].map((k) => k + "/?level=" + level),
  ),
];
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--no-sandbox"],
  });
  const name = "routes-check",
    full = name !== "base",
    urls = full
      ? [...routes, ...more]
      : [
          ...routes.filter((x) => !x.match(/(lessons|printables|original)\//)),
          ...more.slice(0, 4),
          "lessons/A1-01/",
        ];
  let errors = [],
    links = [],
    results = {},
    n = urls.length;
  await Promise.all(
    Array.from({ length: 5 }, async (_, i) => {
      const c = await b.newContext({ viewport: { width: 360, height: 800 } });
      const p = await c.newPage();
      let url;
      p.on("pageerror", (e) => errors.push([url, e.message]));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push([url, r.url(), r.status()]);
      });
      p.on("console", (m) => {
        if (m.type() === "error") errors.push([url, m.text().slice(0, 150)]);
      });
      while (urls.length) {
        url = urls.shift();
        try {
          await p.goto(root + url, { waitUntil: "load", timeout: 12000 });
          await p.waitForTimeout(230);
          let sizes = full ? [320, 360, 390, 414, 768, 1024, 1440] : [360];
          const res = (results[url] = {});
          for (let width of sizes) {
            await p.setViewportSize({ width, height: 850 });
            const x = await p.evaluate(() => {
              const out = document.documentElement.scrollWidth - innerWidth;
              const bad = out
                ? [...document.querySelectorAll("body *")]
                    .filter(
                      (e) => e.getBoundingClientRect().right > innerWidth + 2,
                    )
                    .slice(0, 4)
                    .map((e) => e.nodeName + "." + e.className)
                : [];
              return {
                out,
                bad,
                title: document.querySelector("h1")?.innerText?.slice(0, 60),
                err: /could not load|unable to load|couldn.t load/i.test(
                  document.body.innerText,
                ),
                links: [...document.links]
                  .map((a) => a.href)
                  .filter((s) => s.startsWith(location.origin)),
              };
            });
            if (width === 360) {
              res.title = x.title;
              links.push(...x.links);
              if (x.err) errors.push([url, "load warning"]);
            }
            if (x.out > 1) res[width] = [x.out, x.bad];
          }
        } catch (e) {
          errors.push([url, e.message]);
        }
      }
      await c.close();
    }),
  );
  const broken = [
    ...new Set(
      links.map((l) =>
        decodeURIComponent(
          new URL(l).pathname.replace("/German-Pocket-Teacher/", "site/"),
        ),
      ),
    ),
  ].filter(
    (f) =>
      !fs.existsSync(
        require("path").resolve(__dirname, "..", f.replace(/^site\//, "")),
      ),
  );
  const overflows = Object.entries(results).filter(
    ([u, r]) => Object.keys(r).length > 1,
  );
  fs.writeFileSync(
    name + ".json",
    JSON.stringify({ n, errors, broken, overflows, results }, null, 1),
  );
  console.log(
    n,
    errors.length,
    errors.slice(0, 6),
    broken.slice(0, 20),
    overflows.length,
    JSON.stringify(overflows.slice(0, 6)),
  );
  if (errors.length || broken.length || overflows.length) process.exitCode = 1;
  await b.close();
})();
