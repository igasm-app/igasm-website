# igasm.in

The public site of **igasm**, a private journal of intimacy for every gender, soon on iPhone. One page that asks for nothing and makes one want to look, and a few quiet pages round it. The name is written **igasm**, all lowercase, never `iGasm`.

## Voice and compliance (read before you change a word)

- Tasteful and discreet: the bold voice lives in the app. Never explicit.
- No contraception, fertility, medical or diagnostic claim. Informational wellness. Adults, 18 and over.
- iPhone only: do not name Android or Google Play on the home page.
- No invented numbers, quotes, users or badges. Examples are labelled as examples.
- Every sentence about privacy is true of the app today. See "What the page claims": if the app changes, the page changes.
- **For every gender** (the founder, 2 January 2027). Nobody meets a period first: no picture and no line on the home page shows a day of a cycle. The cycle is named once, as something some people have.
- Hyphens only, never an em or en dash. No exclamation marks. Short, plain, warm.
- There is no form and no email field (the founder, 2 January 2027). The addresses people left before that are still kept: see "The old waitlist".

## The home page: under the covers

One bed, one dark red silk sheet, and something glowing under it. The moving gradient and the wordmark above, the sheet below, and one sentence on it: "Go on, look." Whoever pulls the covers down finds a phone with the app on it. The words of the page are these and no more:

| Scene | On the sheet | What is seen |
| --- | --- | --- |
| first | **Go on, look.** | the thing under the sheet, lit from inside, breathing slowly. After a while the covers slip a hand's breadth and come back |
| look | **What did you expect?** A private journal of your intimacy. For every gender, alone or together. | the phone comes out, its foot stays under the hem |
| keep | **Two touches, and the night is kept.** | a film of the real app: a night is kept |
| night | **What you like. With whom. When.** | the page of that night |
| when | **Morning or night?** It finds your patterns, with a cycle or without. | what the app answers: "Most of your moments come late at night." |
| door | **Somebody at the door?** Hidden in one touch. No ads, no trackers. Erased when you say so. | the covers go over the phone in one pull, its light goes out: a made bed |
| end | **Soon, on iPhone.** The key "Show someone" | the phone's own share sheet, or the address copied. The foot |

**Locked, never to be changed:** the moving gradient (`src/components/Background.jsx` says what it is, `src/sky/gradient.js` draws exactly that; nothing is drawn over it, no tint, no scrim, no blur), the `igasm` wordmark (`src/wordmark.css`: same face, same light through it), the logo and favicon.

### How it is built

Vite 6 and React 18 for the words, WebGL2 of our own for the cloth and the gradient. No animation library, no smooth scroll library, nothing from anybody else's server.

- **The words** are written into `index.html` at build time (the plugin in `vite.config.js`, `src/server.jsx`), with the page's styles and its one typeface in the same file, so the first screen stands before any script arrives. `src/main.jsx` takes it over. `src/App.jsx` holds every word; `src/parts/` the wordmark, the phone, Hide, the key, the foot.
- **Scrolling is the browser's own.** The phone and each sentence are `position: sticky`; where the hem lies for a sentence is one number in `src/page.css` (`--t`), how long it stands still to be read another (`--hold`, for a wheel or a trackpad; under a thumb it goes along from the first point), how far behind it the next one comes a third (`--gap`). Space, Page Down and Page Up go from sentence to sentence. Without a script the page still scrolls, shows the phone and says everything.
- **A thumb turns one line at a time.** On a phone (`pointer: coarse`) every flick comes to rest on a sentence: `scroll-snap` on a point at the top of each scene (`[data-scene]::before`), and the end scrolls freely in itself, so the foot can be reached on the smallest window. While a hand or a glide of our own moves the page, `html.is-led` switches that off (`src/bed/stage.js`).
- **Under Safari's bar the silk goes on.** Safari gives its own bar the colour of a fixed thing at the foot of the page, and it cannot read a WebGL canvas: `.under-bar` is a strip that is masked away and never seen. It has to be 12 px high or more, and it may not be made clear with `opacity`.
- **`src/bed/`, the covers.** `stage.js` reads the page's place and says where the hem lies, how the phone stands and what it shows; a hand on the hem moves the page's place. `motion.js`: springs that come to rest without a bounce. `cloth.js` and `shaders.js`: the app's own silk, carried over line by line from its shaders; folds, threads and how the cloth lies over the thing are worked out once for a window, and the light part that is drawn again only reads them. `blush.js`: the warm place under a finger. `film.js`: what the phone shows.
- **Nothing runs for nothing.** The cloth is drawn again only when something in it has changed, the gradient only while it is seen, neither while the tab is away. A phone that cannot draw so many dots sixty times a second gets fewer dots, by itself.
- **The height is kept.** On a phone the page keeps the height it has with the browser's bars (`--h`), so nothing jumps when they go. Only the last page is as high as the window gets without them (`--more`): otherwise its name would lie behind the covers down there. A window that is turned, or really shrinks, is measured anew.
- **The first picture** is a still of the cloth, taken from the living page (`public/bed/`, 18 to 35 KB, one for each shape of window: which one is said in `src/page.css`, `--still`, and in the same words in the preload lines of `index.html`), preloaded from the first lines of the page; the living cloth then comes in its place without a jump. After a change in `src/bed/` they are made again: `scripts/stills.mjs`, and then the cards (`scripts/share-pictures.mjs`).
- **What the phone shows** lies in `public/film/`: `<name>.webp` is a page's first picture, `<name>.mp4` (if there is one) the film that plays once while it is looked at, `<name>-last.webp` its last picture, for whoever sees no film. Real pages of the app, 720 x 1564, with made-up names and nights. Put a file there under the right name and build: no code changes. They are made with `cwebp -m 6 -sharp_yuv -sns 0 -f 0 -segments 1 -q 84`; the two stills of a film are its own first and last frame, taken out of the film, or its colours jump when it begins. The first page comes once the sheet lies there, every other one a sentence before it is needed: whoever does not pull loads no film.
- `src/type.css`: the typeface (Instrument Serif, roman, from `public/fonts/`, its licence beside it), the colours and the sizes. Everything else is the system's own font.

### Hide, and every other way to visit

- **Hide** (the eye at the top right, or Escape): the covers go over the whole page and the tab is called "Notes". A pull, a touch on the eye or Escape brings everything back where it was.
- **The pull** is the same by finger, mouse, wheel, a click on the silk, and Enter on "Go on, look." Of everything a thumb can do only the pull down is ours, on all the silk of the first screen, and at the hem when the phone has just come out; the rest is the page's own scrolling.
- **A browser inside another app** (no share sheet, no clipboard): "Show someone" copies the address in the old way, and where even that is refused it shows "igasm.in". **A phone that saves power** lets no film begin by itself: the phone shows the film's last picture.
- **Hold still** (the small mark in the foot) stops the gradient, the breathing and the slip (WCAG 2.2.2).
- **Reduce Motion**: the covers lie where they belong for each sentence, films show their last picture, nothing moves by itself.
- **Screen readers** hear the sentences in order, and for each scene one sentence about what the phone shows.
- **Two fingers**: a second finger lets the hem go, and a page that has been brought nearer is moved by nobody but the fingers.
- **Large letters** (the "aA" of Safari, a phone's own text size): the small sentences grow, the large ones are large enough; where a sentence then has no room the covers lie higher (`measure` in `src/bed/stage.js`). A browser that shows every page at twice its size is looked after in the same way.
- **No WebGL**: the stills take the cloth's place and move with the page. **Graphics a phone takes away**, mostly while the page is in the background, come back: the stills lie there until the cloth and the gradient are made anew.

### What the page claims, and what proves it

Paths are in the app repo.

| Sentence | Proof |
| --- | --- |
| "Two touches, and the night is kept." | "Log a moment", then a word: `docs/REDESIGN.md`, "Two taps"; the film shows it |
| "What you like. With whom. When." | the pages of a night and of Insights: `docs/FEATURES.md` |
| "Morning or night?", "It finds your patterns" | Insights, every sentence tested first: `features/insights/questions.ts`, `goldenHours.ts` |
| "Hidden in one touch." | the Hide key in `components/page/Page.tsx` |
| "No ads, no trackers." | no such package in the app's `package.json`; this site keeps nothing, counts nothing and asks no other address for anything |
| "Erased when you say so." | the hold to erase in `app/privacy.tsx`, `features/privacy/account.ts` |

Do not claim that a lost phone is not a lost year, or that our servers cannot read anything.

## Run it

```bash
npm install --legacy-peer-deps
npm run dev       # http://127.0.0.1:4321
npm run build     # dist/, static files with relative paths
npm run preview
```

## Deploy

A push to `main` goes live on Vercel. Headers are in `vercel.json`.

## Every other page

Plain html, made at build time from markdown. Each page is one file with its words, its styles and its typeface in it, and one script that all of them share. Without that script every page can be read, printed and used; it adds the moving sky, the living cloth and Hide.

Each is built like a page of the app: above, the gradient with the small wordmark (the one way home) and the page's name; from a fifth of the window down the home page's cloth, calmer, with the words on it. They go out softly at the hem.

| Address | File | What it is |
| --- | --- | --- |
| `/privacy/`, `/privacy/health-data/`, `/terms/`, `/support/`, `/delete/` | `content/privacy.md`, `health-data.md`, `terms.md`, `support.md`, `delete.md` | the legal and store pages. Do not change a word without a reason |
| `/safety/` | `content/safety.md`, not written yet | the page and its link at every foot appear as soon as the file is there |
| `/learn/` and ten pages under it | `content/learn/*.md`, written by `scripts/build-learn.mjs` | the sourced pages, see below |
| `/patterns/`, `/desire/` | `content/patterns.md`, `desire.md` | how the app decides that a pattern is real; three questions about desire, the app's own |
| `/c/` | `content/c.md`, `content/parts/code.html` | the page of a code, see below |
| anything else | `content/404.md`, `content/parts/home.html` | "Nothing here." and the way to the first page |

The app opens `/privacy`, `/terms`, `/support`, `/learn`, `/learn/worth-knowing` and `/c`: these addresses never change.

**To change a page, change its file.** The top of `scripts/build-pages.mjs` says what a file may hold: a title, one sentence, the date, a short version, chapters, lists, tables. A new legal text is copied over the old file and needs nothing else: other usual file names (`privacy-policy.md`), links from file to file (`terms.md`), GitHub's chapter addresses, a "Contents" chapter and lettered lists are understood. A line of its own that says `[FOUNDER: ...]` is left out of the page and said aloud in the build. The build stops at a dash longer than a hyphen, a link that leads nowhere, markup in place of markdown, two files for one page, and at a `[FOUNDER: ...]` inside a sentence.

```bash
node scripts/build-pages.mjs                      # checks the texts, says what every file becomes
IGASM_CONTENT=<folder> npm run build              # the same site from another folder of texts, for a trial
```

- `src/pages/book.css`: the one hand of these pages. From back to front: the cloth, the words, and over the words the gradient and the hem once more (`.hem`), masked away at its foot. So a word goes out at the hem without a script, and nothing of ours runs while somebody reads. A page's name stands on one line: `--w` is how wide it is, worked out from its letters in `scripts/build-pages.mjs`. A page that is printed is black on white, with the addresses of the sources.
- `src/pages/page.js`: Hide, the mark that holds the picture still, and the pages that do something: `questions.js` (`/desire/`), `cycles.js` (`/learn/cycle-length/`), `code.js` (`/c/`). It keeps nothing and asks nobody: the browser itself is told so (`connect-src 'none'` in every page).
- `src/pages/bed.js`: the cloth of `src/bed/` for these pages (there is no second one): where the hem lies, the warm place under a finger or a pointer, the light under words that were chosen, the thing that shines under a code, the pull after Hide. It draws only when something in the cloth has changed. Its first picture is a still, as at home: `public/bed/page-phone.webp`, `page-pad.webp`, `page-wide.webp`, made by `scripts/stills.mjs`. Without WebGL the stills stay.
- `src/parts/parts.css`, `src/parts/notes.js`: what the home page and these pages have in common: the eye, the foot, the page called "Notes".
- `src/sky/`: the locked gradient, drawn by a small engine of our own in place of the library, on every page since January 2027: 3 KB where the library needs 300 with React and three.js. It draws only while it is seen. `data-at` on a page is the second at which its gradient begins, one for a phone and one for a desk (`PAGES` in `scripts/build-pages.mjs`): moments at which the strip over the hem is alive. Without WebGL or without a script a still picture of it stands there (`public/sky.webp`).

## Learn: the sourced pages (igasm.in/learn)

Eleven pages, **generated** by `scripts/build-learn.mjs` from the app's own files (`features/learn/cycleGuide.ts` and `features/learn/cards.ts`), so the site says exactly what the app says. After either file changes:

```bash
IGASM_APP=<path to the app repo> node scripts/build-learn.mjs      # default: ../igasm; it only reads there
```

and commit `content/learn/`. The first page has what is for everybody first; what is about a cycle stands together under "If you have a cycle" (a rule of the founder: nobody meets a period first). Then the seven sets of the cycle guide, things worth knowing, a list to print before an appointment, and a calculator that runs only in the browser (no network, no storage, no prediction). How sure a sentence is stands in words ("Well supported.", "Fairly well supported.", "Studies are few, or do not agree."). Each page says who wrote it and from what, and promises no reviewer. Every build stops at the app's banned words on these pages; the one standing line about pregnancy is the only exception.

The foot of the home page leads to them since January 2027. They still carry `noindex`: to let search engines in, take `/^learn\//` out of `noindex` in `scripts/build-pages.mjs`.

## The old waitlist

Until January 2027 the home page took email addresses. They lie in the Supabase table `public.waitlist_signup`, readable only with the service key:

```bash
npm run waitlist                      # count, sources, most recent
npm run waitlist:real                 # without our own test rows
npm run waitlist:csv > waitlist.csv   # everything
```

The key is read from `$SUPABASE_SERVICE_ROLE_KEY` or `../igasm-creds/service_role_key.txt`, never committed (`scripts/waitlist-export.mjs`).

## The page of a code (igasm.in/c#CODE)

`content/c.md`, `content/parts/code.html` and `src/pages/code.js`. The app shares `https://igasm.in/c#K7Q2-M9XA`; any case or grouping works (`src/lib/inviteCode.js` mirrors the app's `features/partners/codeShape.ts`), and a 24-character invite is taken too. The code lives only in the part of the address after `#`, which a browser never sends; the page can ask nobody for anything, keeps nothing, sends no referrer, and is `noindex`.

Something small shines under the silk, with the letters of the code over it. Touch it to copy. A code that is not whole says so; without a code the page says what one is.

**On the day igasm is in the store** write the App Store address into `content/store.mjs`. The page then offers "Open igasm" (`igasm://rooms/join?code=CODE`) and "Get igasm for iPhone" in place of "You are early".

## Share pictures

`public/og.jpg` (the first page and most others), `og-code.jpg` (`/c/`), `og-desire.jpg` (`/desire/`): 1200x630, under 200 KB, drawn by `scripts/share-pictures.mjs` with the site's own gradient, wordmark and cloth. All three say "Go on, look." and none says what lies there: something glows, something small glows, a hand has left a warm trace. What matters stands in the square in the middle, which is all some chats show. The same file makes `public/sky.webp`. If a picture changes, its words change with it: `SHARE` in `scripts/build-pages.mjs` and `og:image:alt` in `index.html`.

## Checks worth repeating

- **Gradient and wordmark unchanged:** `scripts/pixel-compare.mjs` compares two builds at the same moments of a virtual clock. The page before the redesign against this one: no pixel of the gradient differs at 1440 and 390, at 2, 8 and 20 seconds (2026-12-24).
- **The home page (2027-01-02):** looked at from 195 x 332 to 2560 x 1440 in Chromium, at 390 x 664, 375 x 553 and 1280 x 800 in WebKit too; as it moves, by thumb, mouse, wheel and keyboard, with Hide, without WebGL, without a script, with Reduce Motion, with letters at 150 and 200 percent (as the "aA" of Safari makes them, tried in Chromium), with a second finger in the middle of a pull, brought nearer with two fingers, turned at every scene, while a browser's bars come and go, after the graphics were taken away, in a browser that gives neither share sheet nor clipboard, where no film may play, and on the way back from Privacy. No console errors, no request to another address. The worst contrast of any word at rest is 7.5 to 1. On a processor four times slower than this Mac, with 1.6 Mbit/s and 150 ms, four runs on a crowded night: the first words after 496 to 772 ms, the largest picture after 616 to 800 ms, the living cloth after 1.2 to 1.4 s, layout shift 0.0006. 204 KB until somebody pulls, 886 KB with every picture and the film. 60 pictures a second on this Mac while it is pulled. Under Hide and with Hold still nothing is drawn at all, and after going to 35 places its script holds as much memory as before (2 MB). Not measured on a real phone by this page's builder.
- **The reading pages (2027-01-02):** all twenty, with every state of `/c/` and the page that is not there, at 390, 820 and 1440 in Chromium: no console errors, no request to another address, nothing wider than the window. All of them without a script, at 200 percent text and printed as well; some at 195 and 320 wide, on a phone's side and without WebGL, and two in WebKit. The worst contrast of any word: 5.8 to 1 on the sheet, 4.8 under a warm finger, 9 for the letters of a code, 5.3 for a page's name over nearly twelve minutes of the gradient. At rest and while somebody scrolls only the gradient is drawn, 29 pictures a second; under the covers nothing. 69 to 90 KB for a whole page (25 to 27 of it the page with its styles and its typeface, 17 the script, 16 to 25 the still of the cloth). On a processor four times slower than this Mac, with 1.6 Mbit/s and 150 ms, six runs beside much other work: first paint after 456 to 1396 ms, the living cloth after 0.8 to 1.9 s, no shift of the layout. The three legal texts stand on their pages word for word as in `content/`. Not seen on a real phone yet.
- **Sources (2027-01-02):** every address in the learn pages was asked. One had moved (Cochrane: `MOVED` in `scripts/build-learn.mjs`; the app still has the old one), one was cut short at a bracket by our own builder (Mitchell et al. 2013). Some publishers refuse programs, so for those only the step from doi.org to the article was seen.
- **Live audit (2026-11-13):** every page and link answered, no console errors, no sideways scrolling at 375 px, titles, descriptions and share tags on every indexed page, security headers in place, no cookies or analytics. Apple's support address (`/support/`) and the account deletion address (`/delete/`) meet the store rules.
- **Open:** `www.igasm.in` points at Vercel but is not added to the project, so `https://www.igasm.in` fails its certificate. Add it in Vercel, Domains, as a redirect to `igasm.in`.
- **Dependencies:** Vite 6.4.6 since 2026-11-18, for the dev server advisories; the full comparison is in this file's history. `npm audit` still listed one picomatch advisory in build tooling then, with no fixed release. No page uses `gsap`, `lenis`, `@react-three/drei` or `@paper-design/shaders-react` any more: they can leave `package.json`. `three`, `@react-three/fiber` and `@shadergradient/react` are only needed for the app's copy of the gradient (next line).
- **The app's copy of the gradient** is built from this repo: `gradient.html`, `vite.gradient.config.js`, `scripts/sync-app-gradient.mjs`.

## Repo

`github.com/igasm-app/igasm-website`, branch `main`. How the design skills are applied: `SKILLS.md`.
