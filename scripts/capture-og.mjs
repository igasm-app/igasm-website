// The share image (public/og.jpg, 1200x630): a still of the site's own first screen, the moving gradient and the igasm
// wordmark exactly as the built page draws them, and the page's first line. Not part of the build: run it by hand when the
// first screen changes.
//
//   npm run build && npx serve -l 4599 dist                       # in one terminal
//   PLAYWRIGHT=<path to playwright/index.js> node scripts/capture-og.mjs <folder> [http://localhost:4599/]
//
// It writes 24 frames 2.5 s apart (the gradient moves), at 2x for crisp type. Pick the frame where the gradient lies best
// round the words and the streak of light is not on the "g" (it stops at a line there, fine in motion, not in a still), scale
// it to 1200x630 and save it as a JPEG under 200 KB. Only the capture hides the two buttons, the
// form and the line above it, and sets the wordmark and the first line in the middle of 630 px.
const lib = await import(process.env.PLAYWRIGHT || "playwright");
const { chromium } = lib.chromium ? lib : lib.default;
const [out, url = "http://localhost:4599/"] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
await page.goto(url, { waitUntil: "load" });
await page.addStyleTag({
  content: `
  .controls, .opening .about, .opening .waitlist, main > :not(.opening), .foot { display: none !important; }
  .opening { height: 630px !important; min-height: 0 !important; padding: 0 78px !important; grid-template-rows: 1fr auto auto 1fr !important; }
  .opening .wordmark-wrap { grid-row: 2 !important; }
  .first { grid-row: 3 !important; margin-top: 66px !important; font-size: 98px !important; }`,
});
await page.waitForTimeout(2500);
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/f${String(i).padStart(2, "0")}.png` });
}
await browser.close();
