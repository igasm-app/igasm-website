# igasm.in

The public site of **igasm**, a private journal of intimacy and the cycle, soon on iPhone. One page that asks for one thing (an email address), and a few quiet pages round it. The name is written **igasm**, all lowercase, never `iGasm`.

## Voice and compliance (read before you change a word)

- Tasteful and discreet: the bold voice lives in the app. Never explicit.
- No contraception, fertility, medical or diagnostic claim. Informational wellness. Adults, 18 and over.
- iPhone only: do not name Android or Google Play on the home page.
- No invented numbers, quotes, users or badges. Examples are labelled as examples.
- Every sentence about privacy is true of the app today. See "What the page claims": if the app changes, the page changes.
- Hyphens only, never an em or en dash. No exclamation marks. Short, plain, warm.
- What we promise about mails stays word for word: "Your invitation arrives before the door opens." and "Just your email, nothing else. Encrypted, never sold, and gone the moment you ask."

## The home page: 23:41

Scrolling is time passing. The page is one take that moves from one minute to one year, and two lights go through all of it: they stand in the colon of a clock, fly to a date in a month, close into a ring, lie on the horizons of a year, and come home to the visitor's own clock. Nothing cuts.

| Scene | What stands there | What a visitor can do |
| --- | --- | --- |
| Opening | the wordmark, one line, the email field. On the first pull a light rises behind the dot of the i, leaves it, and falls into the clock | join |
| 23:41 | a clock; the lower light is your night | hold the light, or choose a word: it rises with the answer. "Kept." |
| 00:20 | the upper light is someone else | hold the two lights (or press the words): they slide together, and both sides open |
| 1 month | this month's real grid, an example's nights round their dates | read it |
| 3 months | the same nights as one ring, by cycle and by weekday | go round it day by day, by finger, mouse or arrow keys |
| 1 year | thirteen horizons, so that "a year ago tonight" stands on the same date | open that night |
| Who can see it | the phone, our copy, and three places nothing goes to | Hide |
| Now | the visitor's own time, both lights lit | join |

**Locked, never to be changed:** the moving gradient (`src/components/Background.jsx`: its parameters, and nothing drawn over it, no tint, no scrim, no blur), the `igasm` wordmark (`src/wordmark.css`: same face, same light through it), the "i" logo and favicon.

**The light.** Every light is an eclipse: a dark disc with light behind it, grained like the gradient. Never a glowing ball. The laws are the app's (`docs/REDESIGN.md` in the app repo, sections 1 to 3).

### How it is built

Vite 6 and React 18. No animation library, no smooth scroll library: native scrolling.

- `index.html` is written at build time by the plugin in `vite.config.js`: the whole page's words, its styles and its one typeface are in the file, so the first screen is painted before any script arrives. It shows itself once all of it is there, in its own face: nothing is painted half and then moved. Where web fonts are blocked a system serif stands in, set to our width (`src/type.css`). `src/server.jsx` renders, `src/main.jsx` hydrates.
- `src/scenes/`: one file for each scene. `src/parts/`: the wordmark, the form, Still and Hide, the app's screen, the footer, and `veil.js` (words leave before they reach the two buttons).
- `src/lights/`: one WebGL2 canvas for every light on the page. `film.js` the shaders (written from the app's own), `gl.js` the plumbing, `data.js` the nights as small textures, `stage.js` where each light stands at each scroll position. It draws only when something changes, and sleeps when the tab is hidden or no light is on screen. A page opened behind another one begins asleep: it measures, warms up and draws when it is first looked at.
- `src/lib/example.js`: the example month, cycle and year. Its two sentences are true of its own numbers: days 10 to 16 average 4.17 of 5 against 2.25 for the other days, and every weekday averages 3.0 to 3.3.
- `src/parts/AppScreen.jsx`: the slot for the app's Home. It is drawn in the page for now; put a real capture there when the app's new Home is final.
- `src/room.css`: the room every page can stand in: the gradient's place, Still and Hide. `src/page.css`: the scenes. Small words on the gradient wear a soft dark halo of their own, as in the app, so they keep 4.5 to 1 on the brightest spot the gradient ever has; the gradient itself is never dimmed.
- `src/type.css`: the typeface (Instrument Serif, roman, from `public/fonts/`, its licence beside it), the colours and the sizes. Everything else is the system's own font. The home page asks no other company for anything.

### Still, Hide, and every other way to visit

- **Still** stops all motion, the gradient's too (WCAG 2.2.2). **Hide** takes words and lights away and leaves the gradient. Both stand top right all the way down.
- **Reduce Motion** shows finished scenes and a still gradient.
- **Keyboard and screen readers**: every interaction has a button, a choice or arrow keys. The scenes read in order as plain sentences. The canvas is hidden from screen readers.
- **No WebGL**: the page is complete, with the lights drawn by styles. The same happens if the graphics are lost on the way.
- **No script**: the whole page can be read, and the form says where to write.

### What the page claims, and what proves it

Paths are in the app repo.

| Sentence | Proof |
| --- | --- |
| "Your patterns are worked out here." (your phone) | `features/insights/compute.ts` and `data.ts` run on the phone; no server function works out insights. The one AI function (`supabase/functions/ai-insights`) is switched off: `docs/DECISIONS.md` D7 |
| "They keep the copy, and they can read it." (our servers) | `docs/DECISIONS.md` D3 (readable by our servers, not end to end encrypted), `features/privacy/labelRows.ts` |
| "Nothing goes to these." (advertisers, analytics tools, data buyers) | no such package in `package.json`; the crash reporter has no address to send to (`lib/sentry.ts`) |
| "Neither side opens until both are kept." | `docs/ROOMS.md` 5.4 |
| "Take it all with you, or hold one button and erase everything." | export and the hold to erase in `app/privacy.tsx`, `features/privacy/account.ts` |
| "The app has the same button." | the Hide key in `components/page/Page.tsx` |
| "This page keeps the same promises: no cookies, no trackers." | this repo: no storage, no analytics, and one outside address, called only when someone sends the form (`src/lib/waitlist.js`) |

Do not claim that a lost phone is not a lost year, or that our servers cannot read anything.

## Run it

```bash
npm install --legacy-peer-deps
npm run dev       # http://127.0.0.1:4321
npm run build     # dist/, static files with relative paths
npm run preview
```

`npm run dev` does not serve folder indexes under `public/` (`/privacy/`, `/learn/` and so on): look at those on the built `dist/`.

**Never test with the live form.** Catch the request in the browser instead.

## Deploy

A push to `main` goes live on Vercel. Headers are in `vercel.json`.

## The other pages

- `public/privacy`, `terms`, `support`, `delete`: the legal and store pages. Do not change a word without a reason.
- `public/desire`, `patterns`: how desire works, and how the app decides that a pattern is real.
- `public/learn`: the cited pages, see below.
- `c/index.html` with `src/invite.jsx`: the invite page, see below.

These pages still wear the look from before the redesign (`src/styles.css` for the invite page, a style block in each static page) and load their fonts from Google. They move to the new look next.

## Learn: the cited pages (igasm.in/learn)

Eleven static pages under `public/learn/`, **generated** by `scripts/build-learn.mjs` from the app's own cited files (`features/learn/cycleGuide.ts` and `features/learn/cards.ts`), so the site says exactly what the app says. After either file changes, or the template does:

```bash
IGASM_APP=<path to the app repo> node scripts/build-learn.mjs      # default: ../igasm
```

and commit the pages: the hub, the seven cycle-guide sets, things worth knowing, a printable "before your appointment" list and a cycle-length calculator that runs only in the browser (no network, no storage, no prediction). The build fails on the app's banned words (checked over each page's whole visible text; the one standing pregnancy line is the only exception), on any em or en dash, and on a source that is not https.

**Clinician review is pending.** Every page says so and carries `noindex`, and the hub is not linked from the home page. When a reviewer signs off: put their name and date in `REVIEW` in the generator, drop the `noindex` line, regenerate, and add a Learn link to the footer.

## Waitlist: reading the signups

Addresses land in the Supabase table `public.waitlist_signup`. The public can only add one (the `join_waitlist` function), never read one, so the list is readable only with the service key:

```bash
npm run waitlist                      # count, sources, most recent
npm run waitlist:real                 # without our own test rows
npm run waitlist:csv > waitlist.csv   # everything
```

The key is read from `$SUPABASE_SERVICE_ROLE_KEY` or `../igasm-creds/service_role_key.txt`, never committed (`scripts/waitlist-export.mjs`).

## Invite links (igasm.in/c#CODE)

`c/index.html` with `src/invite.jsx` (a second Vite entry). The app shares `https://igasm.in/c#K7Q2-M9XA` (a room code) or `https://igasm.in/c#<24-character invite code>`; any case or grouping works (`src/lib/inviteCode.js` mirrors the app's `features/partners/codeShape.ts`). The code lives only in the part of the address after `#`, which browsers never send to a server; the page makes no request with it, logs nothing, sends no referrer, and is `noindex`. It offers "Open in igasm" (`igasm://rooms/join?code=CODE`) and, below, the code in groups of four with a Copy button and the way to enter it by hand. No names, and nothing about the room.

## Share image

`public/og.jpg` (1200x630, under 200 KB) is the card for every indexed page: a still of the site itself, the gradient and the wordmark as the built page draws them, and "Some nights are worth keeping." To take it again: `scripts/capture-og.mjs` (the recipe is at its top). The learn pages, `/c` and the 404 are noindex and carry none.

## Checks worth repeating

- **Gradient and wordmark unchanged:** `scripts/pixel-compare.mjs` compares two builds at the same moments of a virtual clock. The page before the redesign against this one: no pixel of the gradient differs at 1440 and 390, at 2, 8 and 20 seconds (2026-12-24).
- **Live audit (2026-11-13):** every page and link answered, no console errors, no sideways scrolling at 375 px, titles, descriptions and share tags on every indexed page, security headers in place, no cookies or analytics. Apple's support address (`/support/`) and the account deletion address (`/delete/`) meet the store rules.
- **Open:** `www.igasm.in` points at Vercel but is not added to the project, so `https://www.igasm.in` fails its certificate. Add it in Vercel, Domains, as a redirect to `igasm.in`.
- **Dependencies:** Vite 6.4.6 since 2026-11-18, for the dev server advisories; the full comparison is in this file's history. `npm audit` still listed one picomatch advisory in build tooling then, with no fixed release. The home page does not use `gsap`, `lenis`, `@react-three/drei` or `@paper-design/shaders-react` any more: they can leave `package.json` once the invite page has moved.
- **The app's copy of the gradient** is built from this repo: `gradient.html`, `vite.gradient.config.js`, `scripts/sync-app-gradient.mjs`.

## Repo

`github.com/igasm-app/igasm-website`, branch `main`. How the design skills are applied: `SKILLS.md`.
