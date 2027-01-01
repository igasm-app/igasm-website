import { build, defineConfig } from "vite";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { setPages, writePages } from "./scripts/build-pages.mjs";

const here = (p) => resolve(import.meta.dirname, p);
/** What the phone on the first page can show: a film or a last picture is used as soon as its file lies in public/film. */
const shown = (end) => ["home", "keep", "night", "cycle"].filter((name) => existsSync(here(`public/film/${name}${end}`)));
const define = { __FILMS__: JSON.stringify({ films: shown(".mp4"), lasts: shown("-last.jpg") }) };

/**
 * The home page is written into index.html when the site is built: its words (src/server.jsx), its styles and its one
 * typeface, so the first screen is painted from a single file, in the right face, before any script arrives. The dev
 * server does the same with the live source.
 */
function firstScreen() {
  const mark = "<!--app-->";
  const face = () => `data:font/woff2;base64,${readFileSync(here("public/fonts/InstrumentSerif-Regular.woff2")).toString("base64")}`;
  let html = null;
  const rendered = async () => {
    if (html) return html;
    const out = await build({
      configFile: false,
      root: here("."),
      cacheDir: here(".vite/cache"),
      logLevel: "error",
      plugins: [react()],
      define,
      css: { postcss: { plugins: [] } },
      build: { ssr: here("src/server.jsx"), write: false },
    });
    const code = (Array.isArray(out) ? out[0] : out).output[0].code;
    mkdirSync(here(".vite"), { recursive: true });
    const file = here(".vite/first-screen.mjs");
    writeFileSync(file, code);
    html = (await import(`${pathToFileURL(file).href}?${code.length}`)).render();
    return html;
  };
  return {
    name: "igasm-first-screen",
    transformIndexHtml: {
      order: "post",
      async handler(page, ctx) {
        if (!page.includes(mark)) return page;
        if (ctx.server) return page.replace(mark, (await ctx.server.ssrLoadModule("/src/server.jsx")).render());
        let css = "";
        const out = page.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (all, href) => {
          const asset = ctx.bundle?.[href.replace(/^\.?\//, "")];
          if (!asset) return all;
          css += asset.source;
          return "";
        });
        css = css.replace(/url\([^)]*InstrumentSerif-Regular\.woff2[^)]*\)/g, `url(${face()})`);
        // the face comes with the words, so there is nothing to wait for: no other face is ever shown in its place
        css = css.replace(/font-display:\s*swap/g, "font-display:block");
        return out.replace("</head>", `<style>${css}</style></head>`).replace(mark, await rendered());
      },
    },
  };
}

/** Every other page (privacy, learn, the invitation, 404 ...) is set from content/ by scripts/build-pages.mjs. */
function readingPages() {
  let out = null;
  return {
    name: "igasm-reading-pages",
    configResolved: (c) => void (out = c.command === "build" ? resolve(c.root, c.build.outDir) : null),
    closeBundle: () => (out ? writePages(out) : undefined),
    configureServer: (server) =>
      void server.middlewares.use(async (req, res, next) => {
        const path = req.url.split(/[?#]/)[0];
        if (path === "/" || /\.\w+$/.test(path) || path.startsWith("/@") || path.startsWith("/src/")) return next();
        try {
          const pages = await setPages({ script: "/src/pages/page.js", dev: true });
          const page = pages.find((p) => p.path === (path.endsWith("/") ? path : `${path}/`)) || pages.find((p) => p.file === "404.html");
          res.setHeader("Content-Type", "text/html");
          res.end(await server.transformIndexHtml(req.url, page.html));
        } catch (e) {
          next(e);
        }
      }),
  };
}

// Static, host-anywhere build (relative asset paths).
export default defineConfig({
  base: "./",
  plugins: [react(), firstScreen(), readingPages()],
  define,
  // node_modules may be shared between worktrees, so the cache lives here (git-ignored).
  cacheDir: ".vite/cache",
  // Pin PostCSS here so a stray postcss.config above the repo (e.g. in the home folder) is never picked up.
  css: { postcss: { plugins: [] } },
  server: { port: 4321, strictPort: true, host: "127.0.0.1", fs: { strict: false } },
  build: {
    outDir: "dist",
    assetsInlineLimit: 0,
    rollupOptions: { input: { main: here("index.html") } },
  },
});
