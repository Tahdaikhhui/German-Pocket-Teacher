// Build a static opening view in a fresh browser, with no activity or profile data.
// Only public headings, navigation links and illustrations can be emitted here.
const fs = require("fs"),
  path = require("path"),
  { chromium } = require("playwright");
const base = "/German-Pocket-Teacher/",
  root = path.resolve(__dirname, "..");
const courseDirs = fs
  .readdirSync(path.join(root, "lessons"))
  .filter((s) => /^[AB][12]-\d\d$/.test(s))
  .map((x) => "lessons/" + x);
const pages = [
  "listening",
  "reading",
  "speaking",
  "writing",
  "patterns",
  ...courseDirs,
];
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--no-sandbox"],
  });
  const records = [];
  await Promise.all(
    [1, 2, 3, 4].map(async () => {
      const p = await browser.newPage();
      while (pages.length) {
        const route = pages.shift(),
          book = route.startsWith("lessons/");
        await p.goto("http://127.0.0.1:8321" + base + route + "/");
        await p.waitForSelector(book ? "#checks" : "#v10Results", {
          timeout: 12000,
        });
        const [nav, body] = await p.evaluate((book) => {
          const main = document.querySelector("main");
          const header = document.querySelector("header.mast").cloneNode(true);
          header
            .querySelectorAll(".utilities,.dropdown")
            .forEach((e) => e.remove());
          // During script loading every visible link still has a destination.
          for (const button of header.querySelectorAll("button")) {
            const a = document.createElement("a");
            a.href = "/German-Pocket-Teacher/skills/";
            a.textContent = button.textContent;
            button.replaceWith(a);
          }
          const trail = document.querySelector("nav.trail").cloneNode(true);
          trail.querySelectorAll("button, [id]").forEach((e) => e.remove());
          const head = main.querySelector(".pagehead").cloneNode(true);
          if (head.querySelector("button,input,select,textarea"))
            throw Error("Interactive heading");
          const tabs = main.querySelector(".leveltabs")?.cloneNode(true);
          tabs
            ?.querySelectorAll("[aria-current]")
            .forEach((e) => e.removeAttribute("aria-current"));
          const lead = book
            ? '<div class="learncol reading-content">' +
              head.outerHTML +
              "</div>"
            : head.outerHTML + tabs.outerHTML;
          return [
            '<div data-initial-header style="display:contents">' +
              header.outerHTML.replace(/>\s+</g, "><") +
              trail.outerHTML +
              "</div>",
            lead,
          ];
        }, book);
        const file = path.join(root, route, "index.html");
        let html = fs.readFileSync(file, "utf8");
        const oldFallback =
          html.match(/<section class="paper">.*?<\/section>/s)?.[0] || "";
        const module = book ? "courses" : "v10";
        const preload = [
          "core.js?v=academy31",
          "study-audio.js?v=academy31",
          module + ".js?v=academy31",
        ]
          .map(
            (n) =>
              '<link data-study-preload fetchpriority="low" rel="modulepreload" href="' +
              base +
              "js/" +
              n +
              '">',
          )
          .join("");
        const data = book
          ? "lessons.v2.json.gz?v=academy31"
          : route === "patterns"
            ? "patterns-v10.json.gz"
            : route +
              "-v10.json" +
              (["reading","listening"].includes(route) ? "?v=academy31" : "");
        html = html
          .replace(/<link data-study-preload[^>]*>/g, "")
          .replace(
            "</head>",
            preload +
              '<link data-study-preload fetchpriority="low" rel="preload" as="fetch" crossorigin href="' +
              base +
              "data/" +
              data +
              '"></head>',
          )
          .replace(
            /(?:<div data-initial-header.*?<\/nav><\/div>)?<main [^>]*>.*?<\/main>/s,
            nav +
              '<main class="wrap" id="app" tabindex="-1" style="min-height:100vh">' +
              body +
              "<noscript>" +
              oldFallback +
              "<p>Enable JavaScript for playback, exercises and progress.</p></noscript></main>",
          );
        if (
          html.split("data-initial-header").length !== 2 ||
          !html.includes('class="pagehead')
        )
          throw Error(route);
        records.push([file, html]);
      }
      await p.close();
    }),
  );
  await browser.close();
  for (const [file, html] of records) fs.writeFileSync(file, html);
  console.log(records.length + " static study views generated");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
