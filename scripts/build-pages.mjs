// THE READING PAGES OF igasm.in: markdown in content/, html out.
//
//   npm run build                    the whole site; vite.config.js asks this file for these pages
//   node scripts/build-pages.mjs     checks the texts only, and says what every file becomes
//
// Every page is built like a page of the app: the gradient with the small wordmark and the page's name, and under it, at a
// fifth of the window, the sheet with the words on it (src/pages/book.css, src/pages/bed.js).
//
// To change a page, change its file in content/. To add one, put a file there: privacy.md becomes /privacy/ (PAGES below holds
// the address, the name and the place at every foot, and the moment of the sky; a file nobody listed there still gets a page,
// under its own name).
//
// What a file looks like (ordinary markdown, nothing else):
//   # Title                          the page's name
//   One sentence.                    the first on the sheet, set large
//   Last updated 24 December 2026. ... under that sentence on the legal pages, at the end of every other
//   ## The short version             set a little larger than the rest
//   ## 1. Who we are {#who}          a chapter; {#who} is its address when it needs a fixed one
//   {{name}}                         a piece that is more than words: content/parts/name.html
//   ### a smaller heading, paragraphs, lists, tables, **strong**, [links](/terms/)
//   - [A page](/learn/) and a sentence about it: a list of nothing but these becomes a list of doors.
//   (a) lettered lists, two spaces at the end of a line to break it, bare addresses (admin@igasm.in), other files by name
//   (terms.md), chapters the way GitHub writes them (#2-what-we-collect). A "Contents" chapter is left out: the page has its own.
// At the top there may be settings between two lines of ---: path, at (the moment of the sky, on a phone and on a desk),
// about (for search and for a link that is sent on), tab (its name in the tab), share (its picture), class, script, search: no.
//
// The build stops at: a dash longer than a hyphen, a link to a page or a chapter that is not there, a link that is not
// https, markup that is not markdown, a [FOUNDER: ...] inside a sentence. A [FOUNDER: ...] on a line of its own is left out
// of the page and said aloud here.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build, transformWithEsbuild } from "vite";
import { STORE } from "../content/store.mjs";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = resolve(process.env.IGASM_CONTENT || join(SITE, "content"));

/** Address, name at every foot (in this order; a page without one is not there), and the second of the gradient at which the page opens: on a phone, on a desk. */
const PAGES = {
  privacy: { path: "/privacy/", foot: "Privacy", law: true, at: "21 366" },
  "health-data": { path: "/privacy/health-data/", foot: "Health data", law: true, at: "754 391.5" },
  terms: { path: "/terms/", foot: "Terms", law: true, at: "253 21" },
  support: { path: "/support/", foot: "Help", at: "666 504" },
  safety: { path: "/safety/", foot: "Safety", at: "548 36" },
  "learn/index": { foot: "Learn" },
  delete: { path: "/delete/", foot: "Delete my data", at: "405 741" },
  desire: { path: "/desire/", at: "98 585" },
  patterns: { path: "/patterns/", at: "478 36" },
};
/** Other names a file may come with. */
const SAME = { "privacy/health-data": "health-data", "privacy-health-data": "health-data", "consumer-health-data": "health-data", "delete-account": "delete", "delete-your-account": "delete", "privacy-policy": "privacy", "terms-of-use": "terms" };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Typewriter marks become the ones a book has. */
const curly = (s) =>
  s
    .replace(/(^|[\s([{/])"/g, "$1\u201c")
    .replace(/"/g, "\u201d")
    .replace(/(^|[\s([{/\u201c])'/g, "$1\u2018")
    .replace(/'/g, "\u2019")
    .replace(/\.\.\./g, "\u2026");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = (s) => s.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))+\)/g, "$1").replace(/\*\*|\\/g, "");

/** A link to another file of content/ is a link to its page. */
const leads = (href) =>
  href.replace(/^(?:\.\.?\/)*([\w/-]+)\.md(#[\w-]+)?$/, (all, name, chapter = "") => {
    const key = SAME[name] || name;
    return `${PAGES[key]?.path || `/${key.replace(/(^|\/)index$/, "$1")}/`.replace("//", "/")}${chapter}`;
  });

/* ---- markdown ---- */

const BREAK = "\u0001";
/** Words between the marks: a backslash protects a sign, `these` become quotation marks, a line may be broken by hand. */
const said = (s) => esc(curly(s.replace(/`([^`]+)`/g, '"$1"')).replace(/\\([\\*_{}[\]()#+.!|>~-])/g, "$1")).replaceAll(BREAK, "<br />");

function inline(text, where, bare = true) {
  const out = [];
  // (an address may hold brackets of its own, as the one of a study does)
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+"[^"]*")?\)|<(https:\/\/[^>\s]+|[^>\s@<]+@[^>\s]+)>|(?<![\w*\\])[*_](?=\S)([^*_]+?)[*_](?![\w*])|(?<![\w@/.:])([\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,})|(https:\/\/[^\s<>()"]*[^\s<>()".,;:!?])/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if ((m[6] || m[7]) && !bare) continue;
    out.push(said(text.slice(last, m.index)));
    last = m.index + m[0].length;
    if (m[1]) out.push(`<strong>${inline(m[1], where, bare)}</strong>`);
    else if (m[5]) out.push(`<em>${said(m[5])}</em>`);
    else {
      const to = m[3] || m[4] || m[6] || m[7];
      const href = leads(!m[3] && to.includes("@") ? `mailto:${to}` : to);
      where.links.push(href);
      out.push(`<a href="${esc(href)}"${/^https:/.test(href) ? ' rel="noopener"' : ""}>${m[2] ? inline(m[2], where, false) : esc(to.replace(/^https:\/\/(www\.)?|\/$/g, ""))}</a>`);
    }
  }
  out.push(said(text.slice(last)));
  return out.join("");
}

/** Blocks of markdown: [{ kind, ... }]. */
function blocks(lines, where) {
  const list = [];
  let i = 0;
  const flat = (l) => (/(\S {2,}|\\)$/.test(l) ? `${l.trim().replace(/\\$/, "")}${BREAK}` : l.trim());
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      i++;
      continue;
    }
    let m;
    if ((m = line.match(/^(#{1,4})\s+(.+?)(?:\s+\{#([\w-]+)\})?\s*#*\s*$/))) {
      list.push({ kind: "h", level: m[1].length, text: m[2], id: m[3] });
      i++;
    } else if ((m = line.match(/^\{\{([\w-]+)\}\}\s*$/))) {
      list.push({ kind: "part", name: m[1] });
      i++;
    } else if ((m = line.match(/^::\s+(.*)$/))) {
      list.push({ kind: "from", text: m[1] });
      i++;
    } else if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || "")) {
      const cells = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
      const head = cells(line);
      const rows = [];
      for (i += 2; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++) rows.push(cells(lines[i]));
      list.push({ kind: "table", head, rows });
    } else if (/^\s*>/.test(line)) {
      const inner = [];
      for (; i < lines.length && /^\s*>/.test(lines[i]); i++) inner.push(lines[i].replace(/^\s*>\s?/, ""));
      list.push({ kind: "quote", inner: blocks(inner, where) });
    } else if ((m = line.match(/^(\s*)([-*+]|\d+[.)]|\(?[a-z]\))\s+/))) {
      const pad = m[1].length;
      const sort = (t) => (/\d/.test(t) ? "ol" : /[a-z]/.test(t) ? "abc" : "ul");
      const kind = sort(m[2]);
      const items = [];
      while (i < lines.length) {
        const n = lines[i].match(/^(\s*)([-*+]|\d+[.)]|\(?[a-z]\))\s+(.*)$/);
        if (!n || n[1].length !== pad || sort(n[2]) !== kind) break;
        const own = [n[3]];
        const deep = pad + n[2].length + 1;
        for (i++; i < lines.length; i++) {
          if (!lines[i].trim()) {
            // a blank line belongs to the item only when what follows still hangs under it
            if (/^\s+\S/.test(lines[i + 1] || "") && lines[i + 1].search(/\S/) >= deep) own.push("");
            else break;
          } else if (lines[i].search(/\S/) >= Math.min(deep, pad + 2)) own.push(lines[i].slice(Math.min(deep, lines[i].search(/\S/))));
          else if (/^\s*([-*+]|\d+[.)]|\(?[a-z]\))\s+/.test(lines[i]) || /^#{1,4}\s/.test(lines[i])) break;
          else own.push(lines[i].trim());
        }
        items.push(blocks(own, where));
        while (i < lines.length && !lines[i].trim() && /^\s*([-*+]|\d+[.)]|\(?[a-z]\))\s+/.test(lines[i + 1] || "") && lines[i + 1].search(/\S/) === pad) i++;
      }
      list.push({ kind, items });
    } else {
      const own = [];
      for (; i < lines.length && lines[i].trim() && !/^(#{1,4}\s|::\s|\{\{|\s*>|\s*\|.*\|\s*$)/.test(lines[i]) && !(own.length && /^\s*([-*+]|\d+[.)]|\(?[a-z]\))\s+/.test(lines[i])); i++) own.push(flat(lines[i]));
      list.push({ kind: "p", text: own.join(" ").replaceAll(`${BREAK} `, BREAK).replace(new RegExp(`${BREAK}$`), "") });
    }
  }
  return list;
}

const PARTS = {};
function set(list, where) {
  return list
    .map((b) => {
      if (b.kind === "p") return `<p>${inline(b.text, where)}</p>`;
      if (b.kind === "from") return `<p class="from">${inline(b.text, where)}</p>`;
      if (b.kind === "h") return `<h${b.level}${b.id ? ` id="${b.id}"` : ""}>${inline(b.text, where)}</h${b.level}>`;
      if (b.kind === "quote") return `<blockquote>${set(b.inner, where)}</blockquote>`;
      if (b.kind === "part") return part(b.name, where);
      if (b.kind === "table") {
        const row = (cells, tag) => `<tr>${cells.map((c, i) => `<${tag}${tag === "td" ? ` data-of="${esc(curly(plain(b.head[i] || "")))}"` : ' scope="col"'}>${inline(c, where)}</${tag}>`).join("")}</tr>`;
        return `<table><thead>${row(b.head, "th")}</thead><tbody>${b.rows.map((r) => row(r, "td")).join("")}</tbody></table>`;
      }
      // a list whose lines each begin with their own name in bold needs no marks
      const named = b.items.every((x) => x[0]?.kind === "p" && x[0].text.startsWith("**"));
      // and one whose lines each begin with a link is a list of doors: where it leads, and what is there
      const doors = b.items.every((x) => x.length === 1 && x[0].kind === "p" && /^\[[^\]]+\]\([^)]+\)\s+\S/.test(x[0].text));
      const door = (t) => t.replace(/^(\[[^\]]+\]\([^)]+\))\s+(.*)$/, (all, a, rest) => `${inline(a, where)}<span>${inline(rest, where)}</span>`);
      const items = b.items.map((x) => `<li>${doors ? door(x[0].text) : x.length === 1 && x[0].kind === "p" ? inline(x[0].text, where) : set(x, where)}</li>`).join("");
      return `<${b.kind === "abc" ? 'ol type="a"' : b.kind}${doors ? ' class="doors"' : named ? ' class="named"' : ""}>${items}</${b.kind === "abc" ? "ol" : b.kind}>`;
    })
    .join("\n");
}

/** A piece of a page that is more than words (the three questions, the calculator, the code): content/parts/<name>.html. */
function part(name, where) {
  const file = join(CONTENT, "parts", `${name}.html`);
  if (!existsSync(file)) throw new Error(`${where.file}: there is no content/parts/${name}.html`);
  PARTS[name] = readFileSync(file, "utf8");
  const html = PARTS[name].replace(/<!--[\s\S]*?-->\s*/g, "").trim();
  for (const m of html.matchAll(/href="([^"]+)"/g)) where.links.push(m[1]);
  return html.replace(/>([^<]+)</g, (all, t) => `>${curly(t)}<`);
}

/* ---- one file, read ---- */

const MONTHS = "January February March April May June July August September October November December".split(" ");
const DATE = /^\W*(last (updated|changed)|effective|in force)\b/i;

function read(file) {
  const where = { file: relative(SITE, file), links: [], ids: new Set(), left: [], moved: new Map() };
  let text = readFileSync(file, "utf8").replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const meta = {};
  const front = text.match(/^\s*---\n([\s\S]*?)\n---\n/);
  if (front) {
    for (const l of front[1].split("\n")) if (l.includes(":")) meta[l.slice(0, l.indexOf(":")).trim()] = l.slice(l.indexOf(":") + 1).trim();
    text = text.slice(front[0].length);
  }
  // What only the founder can say is never shown as a gap: a line of its own is left out, one inside a sentence stops us.
  text = text
    .split("\n")
    .filter((l) => {
      if (!/\[FOUNDER\b/i.test(l)) return true;
      if (!/^\s*(?:[-*+]\s+|>\s*)?(?:\*\*)?\[FOUNDER\b[^\]]*\](?:\*\*)?\.?\s*$/i.test(l)) throw new Error(`${where.file}: put this on a line of its own, or finish the sentence: ${l.trim().slice(0, 120)}`);
      where.left.push(l.trim());
      return false;
    })
    .join("\n");
  const dash = text.match(/.{0,30}[\u2012-\u2015\u2212].{0,20}/);
  if (dash) throw new Error(`${where.file}: a dash longer than a hyphen: ${dash[0]}`);
  const tag = text.match(/<\/?[a-z][^>]*>/i);
  if (tag && !/^<(https:|[^\s<>@]+@[^\s<>]+>)/.test(tag[0])) throw new Error(`${where.file}: only markdown here, not ${tag[0]}`);

  const own = relative(CONTENT, file).replace(/\.md$/, "");
  const name = SAME[own] || own;
  const known = PAGES[name] || {};
  const list = blocks(text.split("\n"), where);
  const page = {
    name,
    where,
    path: meta.path || known.path || `/${name}/`,
    foot: known.foot,
    law: !!known.law,
    at: meta.at || known.at || "28 10",
    noindex: meta.search === "no" || /^learn\//.test(name),
    share: meta.share,
    kind: meta.class || "",
    script: meta.script,
    text,
    title: "",
    lede: "",
    date: "",
    before: [],
    short: null,
    chapters: [],
  };
  let here = null;
  for (const b of list) {
    if (b.kind === "p" && !page.date && DATE.test(b.text) && b.text.length < 200) {
      page.date = b.text.replace(/\*\*|^[*_]|[*_]$/g, "").replace(/^(last (?:updated|changed)):\s*/i, "$1 ").replace(/(\d{4})$/, "$1.");
      continue;
    }
    if (b.kind === "h" && b.level === 1 && !page.title) page.title = b.text;
    else if (b.kind === "h" && b.level < 3) {
      const n = b.text.match(/^(\d+)[.)]\s+(.*)$/);
      const words = n ? n[2] : b.text;
      if (/^((table of )?contents|on this page|chapters)$/i.test(words)) {
        here = { list: [], own: true }; // a list of chapters in the file: the page makes its own
        continue;
      }
      if (!page.short && !page.chapters.length && /^((the )?short version|in short|(a )?summary|at a glance)\b/i.test(words)) here = page.short = { title: words, list: [] };
      else {
        let id = b.id || slug(plain(words));
        while (where.ids.has(id)) id += "-2";
        where.ids.add(id);
        page.chapters.push((here = { n: n ? n[1] : "", title: words, id, list: [] }));
      }
    } else if (here) {
      if (b.kind === "h") {
        let id = b.id || slug(plain(b.text));
        while (where.ids.has(id)) id += "-2";
        where.ids.add((b.id = id));
      }
      here.list.push(b);
    } else if (b.kind === "p" && !page.lede && b.text.length < 260) page.lede = b.text;
    else page.before.push(b);
  }
  page.title ||= meta.title || "";
  if (!page.title) throw new Error(`${where.file}: no "# Title"`);
  if (!page.date && meta.updated) page.date = `Last updated ${meta.updated.replace(/^(\d{4})-(\d\d)-(\d\d)$/, (all, y, m, d) => `${+d} ${MONTHS[m - 1]} ${y}`)}.`;
  page.about = meta.about || meta.description || plain(page.lede) || plain(page.title);
  page.tab = meta.tab || plain(page.title);
  return page;
}

/* ---- the page ---- */

const face = () => readFileSync(join(SITE, "public/fonts/InstrumentSerif-Regular.woff2")).toString("base64");
async function styles() {
  const css = ["src/type.css", "src/wordmark.css", "src/parts/parts.css", "src/pages/book.css"].map((f) => readFileSync(join(SITE, f), "utf8")).join("\n");
  const small = (await transformWithEsbuild(css, "book.css", { loader: "css", minify: true, target: "safari15" })).code.trim();
  // the face comes with the words, so no other face is ever shown in its place and nothing jumps
  return small.replace(/url\([^)]*InstrumentSerif-Regular\.woff2[^)]*\)/g, `url(data:font/woff2;base64,${face()})`).replace(/font-display:\s*swap/g, "font-display:block");
}

const SHARE = {
  home: ["/og.jpg", "Something glows under a dark red silk sheet. Above it the word igasm, on it the words: Go on, look."],
  code: ["/og-code.jpg", "Something small glows under a dark red silk sheet. Above it the word igasm, on it the words: Go on, look."],
  desire: ["/og-desire.jpg", "A hand has left a warm trace on a dark red silk sheet. Above it the word igasm, on it the words: Go on, look."],
};

/** How wide words are in our serif, in parts of their size: a page's name is set as large as fits on one line, and never on two. */
const WIDE = { 0.24: "ijl.,':;!|\u2019 ", 0.3: "ftrI()-", 0.37: "sczJ", 0.62: "mwM", 0.8: "W", 0.52: "ABDGHKNOQRUVXY" };
const wide = (t) => [...t].reduce((a, c) => a + Number(Object.keys(WIDE).find((w) => WIDE[w].includes(c)) ?? 0.42) - 0.026, 0);

function dated(text, where) {
  return inline(text, where).replace(/(\d{1,2}) ([A-Z][a-z]+) (\d{4})/, (all, d, m, y) => {
    const i = MONTHS.indexOf(m);
    return i < 0 ? all : `<time datetime="${y}-${String(i + 1).padStart(2, "0")}-${d.padStart(2, "0")}">${all}</time>`;
  });
}

function foot(page, all) {
  const links = Object.keys(PAGES)
    .map((k) => PAGES[k].foot && all.find((p) => p.name === k))
    .filter(Boolean)
    .map((p) => `<a href="${p.path}"${p === page ? ' aria-current="page"' : ""}>${esc(p.foot)}</a>`);
  return `<footer class="foot">
<nav aria-label="igasm">
${links.join("\n")}
</nav>
<p><span>igasm is made by Venex Labs.</span> <span>For adults, 18 and over.</span></p>
</footer>
<i class="under-bar" aria-hidden="true"></i>`;
}

/** The founder's wordmark, small (src/wordmark.css). It is the one way home; where a key leads there (404) it is only the name. */
const MARK = '<span class="wordmark-wrap"><span class="wordmark"><span class="wm-base">igasm</span><span class="wm-lit" aria-hidden="true">igasm</span><span class="wm-sheen" aria-hidden="true">igasm</span></span><span class="wm-air" aria-hidden="true"><span class="wm-glow"></span></span></span>';

function body(page, all) {
  const { where } = page;
  const h2 = (c) => `<h2>${c.n ? `<span class="n">${c.n}</span> ` : ""}${inline(c.title, where)}</h2>`;
  const date = page.date ? `<p class="date">${dated(page.date, where)}</p>` : "";
  const words = [
    page.lede ? `<p class="lede">${inline(page.lede, where)}</p>` : "",
    page.law ? date : "",
    set(page.before, where),
    page.short ? `<section class="short">\n<h2>${inline(page.short.title, where)}</h2>\n${set(page.short.list, where)}\n</section>` : "",
    ...page.chapters.map((c) => `<section id="${c.id}">\n${h2(c)}\n${set(c.list, where)}\n</section>`),
    page.law ? "" : date,
  ];
  const home = where.links.includes("/") && page.name === "404";
  return `<main${page.kind ? ` class="${page.kind}"` : ""}>
<header class="head">
${home ? `<span class="home">${MARK}</span>` : `<a class="home" href="/">${MARK}</a>`}
<h1 class="name">${inline(page.title, where)}</h1>
</header>
<div class="words">
${words.filter(Boolean).join("\n")}
</div>
</main>
${foot(page, all)}`;
}

const hash = (s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
const SAY_JS = 'document.documentElement.classList.add("js")';

function html(page, all, css, script, dev) {
  const { where } = page;
  const inside = body(page, all).replace(/\n{2,}/g, "\n");
  const own = `:root{--w:${(wide(curly(plain(page.title))) * 1.03).toFixed(2)}}`;
  const url = `https://igasm.in${page.path}`;
  const [pic, alt] = SHARE[page.share] || SHARE.home;
  const about = curly(page.about);
  const head = curly(plain(page.tab));
  // The browser itself is told that this page may ask nobody for anything: one file of ours, one of our scripts, no more.
  const law = `default-src 'none'; script-src 'self' ${hash(SAY_JS)}; style-src ${hash(css)} ${hash(own)}; font-src data:; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'`;
  const shared = page.name === "404"
    ? ""
    : `<meta property="og:type" content="website" />
<meta property="og:site_name" content="igasm" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(head)}" />
<meta property="og:description" content="${esc(about)}" />
<meta property="og:image" content="https://igasm.in${pic}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${esc(alt)}" />
<meta name="twitter:card" content="summary_large_image" />`;
  const out = `<!doctype html>
<html lang="en" data-at="${page.at}"${page.script ? ` data-page="${page.script}"` : ""}>
<head>
<meta charset="utf-8" />
${dev ? "" : `<meta http-equiv="Content-Security-Policy" content="${law}" />`}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(head)}${/igasm/.test(head) ? "" : " - igasm"}</title>
<meta name="description" content="${esc(about)}" />
${page.noindex ? '<meta name="robots" content="noindex, follow" />' : ""}
${page.name === "c" ? '<meta name="referrer" content="no-referrer" />' : ""}
${page.name === "404" ? "" : `<link rel="canonical" href="${url}" />`}
<meta name="theme-color" content="#000000" />
<meta name="color-scheme" content="dark" />
${shared}
<!-- the still of the cloth this window shows first (src/pages/book.css, --still) -->
<link rel="preload" as="image" type="image/webp" href="/bed/page-phone.webp" media="(max-width: 699px)" fetchpriority="high" />
<link rel="preload" as="image" type="image/webp" href="/bed/page-pad.webp" media="(min-width: 700px) and (max-width: 1000px)" fetchpriority="high" />
<link rel="preload" as="image" type="image/webp" href="/bed/page-wide.webp" media="(min-width: 1001px)" fetchpriority="high" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script>${SAY_JS}</script>
<style>${css}</style>
<style>${own}</style>
<script type="module" src="${script}"></script>
</head>
<body>
<div class="cloth" aria-hidden="true"><i class="laid"></i></div>
<div class="sky" aria-hidden="true"></div>
<div class="hem" aria-hidden="true"><i class="laid"></i></div>
${inside}
</body>
</html>
`;
  return out.replace(/\n{2,}/g, "\n").replaceAll("{{store}}", esc(STORE));
}

/** Every page, read and held against the rules: [{ path, file, page }]. */
export function readPages() {
  const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "parts" ? [] : files(join(dir, e.name))) : e.name.endsWith(".md") ? [join(dir, e.name)] : []));
  const pages = files(CONTENT).map(read);
  for (const p of pages) if (p.name.startsWith("learn/")) p.path = p.name === "learn/index" ? "/learn/" : `/${p.name}/`;
  for (const p of pages) for (const q of pages) if (p !== q && p.path === q.path) throw new Error(`${p.where.file} and ${q.where.file} are the same page, ${p.path}`);
  return pages;
}

/** What /learn may never say (the app's scripts/cycleGuide.test.ts), but for the one standing line about pregnancy. */
export const BANNED =
  /\b(fertile|fertility|ovulation day|safe days?|low-risk days?|can'?t get pregnant|pregnan\w*|conceiv\w*|conception|contracept\w*|endometriosis|pmdd|diagnos\w*|you will feel|cures?|guarantee\w*|always works)\b/i;

function check(pages) {
  const at = new Map(pages.map((p) => [p.path, p]));
  for (const p of pages) {
    if (p.name.startsWith("learn/")) {
      const m = p.text.split("\n").filter((l) => !l.startsWith("Pregnancy is possible on any day")).join("\n").match(BANNED);
      if (m) throw new Error(`${p.where.file}: "${m[0]}" may not be said here`);
    }
    for (const href of p.where.links) {
      if (/^(mailto:|#$)/.test(href) || href === "/" || href.startsWith("/#") || /^\{\{/.test(href)) continue;
      if (/^https:\/\//.test(href)) continue;
      const m = href.match(/^(\/[^#?]*)?(?:#([\w-]+))?$/);
      const to = m && (m[1] ? at.get(m[1].endsWith("/") ? m[1] : `${m[1]}/`) : p);
      if (!to) throw new Error(`${p.where.file}: the link ${href} goes nowhere`);
      if (!m[2] || to.where.ids.has(m[2])) continue;
      // "#2-what-we-collect", as GitHub would write the address of "2. What we collect"
      const bare = (id) => id.replace(/^\d+-/, "").replace(/-/g, "");
      const id = [...to.where.ids].find((x) => bare(x) === bare(m[2]));
      if (!id) throw new Error(`${p.where.file}: ${href} has no such chapter`);
      p.where.moved.set(href, href.replace(/#.*$/, `#${id}`));
    }
    for (const l of p.where.left) console.warn(`  left out of ${p.path} until the founder says it: ${l}`);
  }
}

const fileOf = (path) => (path === "/404.html" ? "404.html" : `${path.slice(1)}index.html`);

/** The html of every page, for a built site (its script by name) or for the dev server. */
export async function setPages({ script, dev = false }) {
  const pages = readPages();
  const css = await styles();
  const out = pages.map((page) => ({ path: page.path, noindex: page.noindex, file: fileOf(page.path), html: html(page, pages, css, script, dev) }));
  check(pages);
  pages.forEach((p, i) => p.where.moved.forEach((to, href) => (out[i].html = out[i].html.replaceAll(`href="${href}"`, `href="${to}"`))));
  return out;
}

/** For search engines: the first page and every page that may be found (not /learn, not the page of a code). */
const sitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", ...pages.filter((p) => !p.noindex).map((p) => p.path).sort()].map((p) => `  <url><loc>https://igasm.in${p}</loc></url>`).join("\n")}
</urlset>
`;

/** The one script of these pages, on its own: { name, code }. */
async function scriptOf() {
  const out = await build({
    configFile: false,
    root: SITE,
    cacheDir: join(SITE, ".vite/cache"),
    logLevel: "error",
    css: { postcss: { plugins: [] } },
    build: { write: false, target: "safari15", rollupOptions: { input: join(SITE, "src/pages/page.js"), output: { format: "es" } } },
  });
  const chunks = (Array.isArray(out) ? out[0] : out).output;
  if (chunks.length !== 1) throw new Error("the pages' script must stay one file");
  const code = chunks[0].code;
  return { name: `assets/pages-${createHash("sha256").update(code).digest("base64url").slice(0, 8)}.js`, code };
}

/** Everything into `out` (dist). */
export async function writePages(out) {
  const js = await scriptOf();
  const pages = await setPages({ script: `/${js.name}` });
  const put = (f, t) => (mkdirSync(dirname(join(out, f)), { recursive: true }), writeFileSync(join(out, f), t));
  put(js.name, js.code);
  for (const p of pages) put(p.file, p.html);
  put("sitemap.xml", sitemap(pages));
  console.log(`reading pages: ${pages.length}, and one script of ${(js.code.length / 1024).toFixed(1)} KB`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pages = readPages();
  await setPages({ script: "/assets/pages.js" });
  for (const p of pages) console.log(p.path.padEnd(36), `${p.chapters.length} chapters`.padEnd(13), p.date.slice(0, 40));
}
