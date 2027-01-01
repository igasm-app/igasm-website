// THE FIRST PICTURE OF THE HOME PAGE: the cloth as it lies before anybody touches it, taken from the living page itself, so the
// one goes over into the other without a jump; and the card a shared link shows (public/og.jpg), the same first screen. Not part
// of the build: run it by hand when the cloth (src/bed) changes, look at what it made, and commit it. Which still a window gets
// is said in src/page.css (`--still`) and in index.html (preload).
//
//   PUPPETEER=<folder with node_modules/puppeteer-core> node scripts/stills.mjs [name ...]
//
// It starts a server of its own; DEV=http://127.0.0.1:4321/ takes the one of `npm run dev` that is already running.
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const puppeteer = createRequire(join(resolve(process.env.PUPPETEER || SITE), "x.js"))("puppeteer-core");

/** The window, its dots, how good the picture is, how far down it goes. `made`: nothing lies under it (no WebGL, no script). */
const STILLS = {
  "phone-1": { w: 375, h: 553, dense: 2, good: 0.86, tall: 812 },
  "phone-2": { w: 390, h: 628, dense: 2, good: 0.86, tall: 844 },
  "phone-3": { w: 390, h: 665, dense: 2, good: 0.86, tall: 844 },
  "phone-4": { w: 390, h: 706, dense: 2, good: 0.86, tall: 860 },
  "phone-5": { w: 390, h: 760, dense: 2, good: 0.86, tall: 900 },
  "phone-6": { w: 390, h: 836, dense: 2, good: 0.86, tall: 910 },
  pad: { w: 820, h: 1180, dense: 1.5, good: 0.84, tall: 1230 },
  "pad-low": { w: 768, h: 954, dense: 1.5, good: 0.84, tall: 1040 },
  "pad-high": { w: 1024, h: 1292, dense: 1.25, good: 0.84, tall: 1420 },
  "wide-1": { w: 1920, h: 768, dense: 1, good: 0.86, tall: 828 },
  "wide-2": { w: 1920, h: 900, dense: 1, good: 0.86, tall: 990 },
  "wide-3": { w: 1920, h: 1080, dense: 1, good: 0.86, tall: 1240 },
  "made-phone": { w: 390, h: 706, dense: 2, good: 0.84, tall: 900, made: true },
  "made-wide": { w: 1920, h: 1000, dense: 1, good: 0.84, tall: 1200, made: true },
};

/** The card: the first screen, nearer, at a good moment of the gradient. 1200 x 630 cut out of a higher window. */
const CARD = {
  at: 84.3,
  styles: `:root { --phone: 840px !important; } .hide { display: none !important; } .first .wordmark-wrap { top: 150px !important; }
    .first .wordmark { font-size: 200px !important; } .go-on { font-size: 88px !important; top: 622px !important; }`,
};

const only = process.argv.slice(2);
const out = join(SITE, "public/bed");
mkdirSync(out, { recursive: true });
let server = null;
if (!process.env.DEV) {
  const { createServer } = await import("vite");
  server = await createServer({ root: SITE, configFile: join(SITE, "vite.config.js"), logLevel: "error", server: { port: 0, strictPort: false, hmr: false } });
  await server.listen();
}
const home = process.env.DEV || server.resolvedUrls.local[0];
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});
try {
  for (const [name, s] of Object.entries(STILLS)) {
    if (only.length && !only.includes(name)) continue;
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.error(name, e.message));
    await page.setViewport({ width: s.w, height: s.h, deviceScaleFactor: s.dense, isMobile: s.w < 1000, hasTouch: s.w < 1000 });
    await page.goto(home);
    await page.waitForFunction("window.__stage?.lies", { timeout: 20000 });
    const url = await page.evaluate((s) => window.__stage.picture("image/webp", s.good, s), s);
    const file = join(out, `${name}.webp`);
    writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
    console.log(name, `${(statSync(file).size / 1024).toFixed(1)} KB`);
    await page.close();
  }
  if (!only.length || only.includes("og")) {
    const html = await (await fetch(home)).text();
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
    await page.setRequestInterception(true);
    page.on("request", (r) => {
      if (r.url() !== home) return r.continue();
      r.respond({ status: 200, contentType: "text/html", body: html.replace(/data-at="[^"]*"/, `data-at="${CARD.at}"`).replace("</head>", `<style>${CARD.styles}</style></head>`) });
    });
    await page.goto(home);
    await page.waitForFunction("document.querySelector('.living .sky.up')", { timeout: 20000 });
    const file = join(SITE, "public/og.jpg");
    await page.screenshot({ path: file, type: "jpeg", quality: 88, clip: { x: 0, y: 118, width: 1200, height: 630 } });
    console.log("og", `${Math.round(statSync(file).size / 1024)} KB`);
  }
} finally {
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2500))]);
  await server?.close();
}
process.exit(0);
