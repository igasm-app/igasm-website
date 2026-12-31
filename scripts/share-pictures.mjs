// THE PICTURES THE SITE SENDS AHEAD OF ITSELF, drawn from the site's own light: the cards a shared link shows (1200 x 630, the
// gradient, the wordmark, one sentence) and the still of the sky for a browser without a script. Not part of the build: run it by
// hand when the wordmark, the gradient or a sentence changes, look at what it made, and commit it.
//
//   PUPPETEER=<folder with node_modules/puppeteer-core> node scripts/share-pictures.mjs <folder to write to> [name ...]
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [out, ...only] = process.argv.slice(2);
if (!out) throw new Error("say where the pictures go");
const puppeteer = createRequire(join(resolve(process.env.PUPPETEER || SITE), "x.js"))("puppeteer-core");

/** The second of the gradient, the sentence, where the light stands in the wordmark (percent), and how large the sentence is. */
const CARDS = {
  og: { at: 36.4, say: "Some nights are worth keeping.", x: 58, y: 44, size: 98 },
  "og-code": { at: 22.4, say: "You have been<br>sent a code.", x: 60, y: 44, size: 84, bed: true },
  "og-desire": { at: 162, say: "How does your desire work?", x: 56, y: 44, size: 98 },
};

const TYPE = { ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".html": "text/html" };
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split("?")[0]);
  const file = path.startsWith("/fonts/") ? join(SITE, "public", path) : join(SITE, path);
  if (path === "/") return r.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>.</title>");
  if (!file.startsWith(SITE) || !existsSync(file) || statSync(file).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": TYPE[extname(file)] || "application/octet-stream" }).end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const home = `http://127.0.0.1:${server.address().port}/`;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});
mkdirSync(out, { recursive: true });
const keep = (name, url) => {
  const file = join(out, name);
  writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
  console.log(name, `${Math.round(statSync(file).size / 1024)} KB`);
};
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 2 });
  for (const [name, card] of Object.entries(CARDS)) {
    if (only.length && !only.includes(name)) continue;
    await page.goto(home);
    await page.evaluate(async (card) => {
      const css = (href) => new Promise((done) => document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href, onload: done })));
      await css("/src/type.css");
      await css("/src/wordmark.css");
      document.head.append(Object.assign(document.createElement("style"), {
        textContent: `
        body { position: relative; width: 1200px; height: 630px; overflow: hidden; isolation: isolate; }
        body > canvas { position: absolute; left: 0; top: 0; z-index: -1; }
        .wordmark-wrap { position: absolute; left: 64px; top: ${card.bed ? 62 : 120}px; --x: ${card.x}%; --y: ${card.y}%; }
        .wm-sheen { display: none !important; }
        .wm-air { --column: 1200px; }
        .say { position: absolute; left: 80px; bottom: ${card.bed ? 66 : 116}px; font: 400 ${card.size}px/0.96 var(--serif); letter-spacing: -0.026em; margin: 0; }`,
      }));
      document.body.innerHTML = `<div class="wordmark-wrap"><div class="wordmark" style="font-size:${card.bed ? 226 : 262}px"><span class="wm-base">igasm</span><span class="wm-lit">igasm</span></div><div class="wm-air"><div class="wm-glow"></div></div></div><p class="say">${card.say}</p>`;
      const { gradient } = await import("/src/sky/gradient.js");
      const sky = document.createElement("canvas");
      sky.style.cssText = "width:1200px;height:630px";
      const light = gradient(sky);
      light.size(1200, 630);
      while (!light.ready()) await new Promise((r) => setTimeout(r, 20));
      document.body.prepend(sky);
      if (card.bed) {
        const { draw, teach } = await import("/src/pages/light.js");
        const { PAIR, SHEET } = await import("/src/lights/bed.js");
        teach("pair", PAIR);
        teach("sheet", SHEET);
        const [a, b, hem] = [{ x: 772, y: 214, r: 150 }, { x: 1030, y: 244, r: 128 }, 352];
        const pair = document.createElement("canvas");
        const sheet = document.createElement("canvas");
        sky.after(pair, sheet);
        draw(pair, 1200, 420, "pair", { uOne: [a.x, a.y, a.r, 0.15], uTwo: [b.x, b.y, b.r, 0.1], uHem: hem, uUnder: 0.8, uFinger: [0, 0, 0] }, 2);
        draw(sheet, 1200, 630 - 260, "sheet", { uHem: hem - 260, uL0: [a.x, 92 + 150, 128, 1.05], uL1: [b.x, 92 + 162, 116, 1], uWords: [150, 560], uU: 5.4, uFold: 118, uWeave: 1.5, uEnd: 1, uSeeds: [3.7, 0] }, 2);
        sheet.style.top = "260px";
      }
      await document.fonts.load('80px "Instrument Serif"');
      await document.fonts.ready;
      light.draw(card.at);
      // what was drawn is gone after a frame, a copy is not
      const still = Object.assign(document.createElement("canvas"), { width: 1200, height: 630 });
      still.getContext("2d").drawImage(sky, 0, 0);
      sky.replaceWith(still);
    }, card);
    const shot = await page.screenshot({ encoding: "base64", type: "png" });
    keep(`${name}.jpg`, await page.evaluate(async (png) => {
      const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const c = Object.assign(document.createElement("canvas"), { width: 1200, height: 630 });
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(picture, 0, 0, 1200, 630);
      return c.toDataURL("image/jpeg", 0.82);
    }, shot));
  }
  if (!only.length || only.includes("sky")) {
    await page.goto(home);
    keep("sky.webp", await page.evaluate(async () => {
      const { gradient } = await import("/src/sky/gradient.js");
      const c = document.createElement("canvas");
      const light = gradient(c);
      light.size(1440, 900);
      while (!light.ready()) await new Promise((r) => setTimeout(r, 20));
      light.draw(198);
      const flat = Object.assign(document.createElement("canvas"), { width: 1440, height: 900 });
      const x = flat.getContext("2d");
      x.fillRect(0, 0, 1440, 900);
      x.drawImage(c, 0, 0);
      return flat.toDataURL("image/webp", 0.34);
    }));
  }
} finally {
  await browser.close();
  server.close();
}
