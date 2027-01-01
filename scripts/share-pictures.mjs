// THE PICTURES THE SITE SENDS AHEAD OF ITSELF: the cards a shared link shows (1200 x 630) and the still of the sky for a browser
// without a script. A card is the first screen of the home page, nearer: the gradient, the wordmark, the one cloth of the site
// (src/bed) with something under it that gives light, and the words: Go on, look. Nothing in it says what that is. Not part of
// the build: run it by hand when the wordmark, the gradient or the cloth changes, look at what it made, and commit it. What
// each shows is told in words to those who cannot see it: SHARE in scripts/build-pages.mjs, and og:image:alt in index.html.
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

/** `at`: the second of the gradient. `under`: what lies there: its middle, half its width and height, how round it is, how it was
    left (degrees), and its light (from its middle: x, y; how far, how strong). `hand`: where fingers went over the cloth, to and
    from, and how warm that still is. What matters stands in the square in the middle, which is all some chats show. */
const CARDS = {
  og: { at: 366, under: { at: [600, 712], half: [177, 384], round: 55, turn: -7, lamp: [10, -236, 170, 1.1] } },
  "og-code": { at: 54, under: { at: [600, 410], half: [118, 76], round: 26, turn: -8, lamp: [-34, -36, 70, 1], foot: [56, 20, 70, 0.5] } },
  "og-desire": { at: 585, warm: 1.9, hand: [[424, 452, 548, 336], [506, 468, 606, 336], [596, 472, 664, 336], [690, 458, 722, 340]] },
};

const TYPE = { ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".html": "text/html" };
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split("?")[0]);
  const file = path.startsWith("/fonts/") ? join(SITE, "public", path) : join(SITE, path);
  if (path === "/favicon.ico") return r.writeHead(204).end();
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
      const [W, H] = [1200, 630];
      const [hem, size, say] = [306, 112, 54]; // where the sheet begins; the words, and how far over the foot they stand
      const css = (href) => new Promise((done) => document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href, onload: done })));
      await css("/src/type.css");
      await css("/src/wordmark.css");
      document.head.append(Object.assign(document.createElement("style"), {
        textContent: `
        body { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
        canvas { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; }
        .wordmark-wrap { position: absolute; left: 50%; top: 30px; transform: translateX(-50%); --x: 62%; --y: 44%; }
        .wordmark { font-size: 236px; }
        .wm-air { --column: 1200px; }
        .say { position: absolute; left: 0; right: 0; bottom: ${say}px; margin: 0; text-align: center; font: 400 ${size}px/1 var(--serif); letter-spacing: -0.026em; color: #fbead8; }`,
      }));
      document.body.innerHTML = `<div class="wordmark-wrap"><div class="wordmark"><span class="wm-base">igasm</span><span class="wm-lit">igasm</span></div><div class="wm-air"><div class="wm-glow"></div></div></div><p class="say">Go on, look.</p>`;
      await document.fonts.load('80px "Instrument Serif"');
      const until = async (ready) => {
        while (!ready()) await new Promise((r) => setTimeout(r, 20));
      };
      // what was drawn is gone after a frame, a copy is not
      const still = (c) => {
        const copy = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height });
        copy.getContext("2d").drawImage(c, 0, 0);
        return copy;
      };
      const { gradient } = await import("/src/sky/gradient.js");
      const sky = document.createElement("canvas");
      const g = gradient(sky);
      g.size(W, H);
      await until(g.ready);
      g.draw(card.at);
      document.body.prepend(still(sky));

      const { openCloth } = await import("/src/bed/cloth.js");
      const sheet = document.createElement("canvas");
      const cloth = openCloth(sheet);
      await until(cloth.ready);
      cloth.size(W, H, 2, 2.1, 1130); // the folds come nearer than in a window (falls, in src/bed/cloth.js)
      const u = card.under;
      const turn = ((u?.turn || 0) * Math.PI) / 180;
      const small = u ? Math.min(...u.half) / 118 : 1;
      cloth.thing(...(u?.half || [20, 20]), u?.round || 6, u ? 42 * small : 1);
      const hand = card.hand || [];
      cloth.draw({
        hem,
        lag: 0,
        plain: 0,
        night: 1,
        thing: [...(u?.at || [-4000, -4000]), Math.cos(turn), Math.sin(turn)],
        body: [...(u?.half || [20, 20]), u?.round || 6, u ? 9 * small : 0],
        lift: u ? 1 : 0,
        lamp: u?.lamp || [0, 0, 1, 0],
        foot: u?.foot || [0, 0, 1, 0],
        burn: H - say - size * (u ? 0.86 : 0.5), // from here down no light is stronger than the words can bear
        fade: u ? 90 : 40,
        touch: Float32Array.from({ length: 20 }, (_, i) => hand[i >> 2]?.[i & 3] ?? 0),
        warm: Float32Array.from({ length: 5 }, (_, i) => (hand[i] ? card.warm : 0)),
      });
      document.querySelector(".say").before(still(sheet));
    }, card);
    const shot = await page.screenshot({ encoding: "base64", type: "png" });
    keep(`${name}.jpg`, await page.evaluate(async (png) => {
      const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const c = Object.assign(document.createElement("canvas"), { width: 1200, height: 630 });
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(picture, 0, 0, 1200, 630);
      return c.toDataURL("image/jpeg", 0.86);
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
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2500))]);
  server.close();
}
process.exit(0);
