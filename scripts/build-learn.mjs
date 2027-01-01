// igasm.in/learn, written from the app's own cited files: features/learn/cycleGuide.ts (the cycle guide) and features/learn/cards.ts
// (things worth knowing), so the website never says something the app does not. Run it after either file changes:
//
//   IGASM_APP=../core node scripts/build-learn.mjs       (the app's repository; ../igasm when nothing is said)
//
// It writes content/learn/*.md. These files are committed (the site is built without the app) and are set like every other
// page by scripts/build-pages.mjs, which also holds the words /learn may never say. Whoever wrote it is named, and from what;
// no clinician is, because none has read it (the app's features/learn/review.ts). The pages stay out of search engines until
// the founder says otherwise.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BANNED } from "./build-pages.mjs";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP = resolve(SITE, process.env.IGASM_APP ?? "../igasm");
const { GUIDE_CARDS, GROUP_TITLE, PREGNANCY_LINE, GUIDE_FOOTER, guideOrder } = await import(pathToFileURL(join(APP, "features/learn/cycleGuide.ts")).href);
const { LEARN_CARDS } = await import(pathToFileURL(join(APP, "features/learn/cards.ts")).href);

/** The day the words last changed, from the app's own history. */
const changed = execFileSync("git", ["-C", APP, "log", "-1", "--format=%cs", "--", "features/learn/cycleGuide.ts", "features/learn/cards.ts"], { encoding: "utf8" }).trim();
const UPDATED = new Date(`${changed}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** How sure a sentence is, in words. */
const SURE = { strong: "Well supported.", moderate: "Fairly well supported.", mixed: "Studies are few, or do not agree." };

/** The sets, in the order a cycle runs, then those for other bodies. `at` is the moment of the sky, on a phone and on a desk; `door` the few words under its name on /learn. */
const GROUPS = [
  { group: "menstrual", slug: "your-period", at: "21 366", lede: "Comfort, protection and pain during a period, and when pain is worth raising with a clinician.", door: "Comfort, protection, and when pain is worth raising." },
  { group: "follicular", slug: "after-your-period", at: "253 391.5", lede: "The days after a period, when many people notice desire building, and plenty notice no change at all.", door: "Many notice desire building, plenty notice no change." },
  { group: "ovulatory", slug: "mid-cycle", at: "666 504", lede: "Desire in the middle of the cycle on average, why that is only ever an estimate, and the one-sided twinge some people feel.", door: "Why it is only ever an estimate." },
  { group: "luteal", slug: "before-your-period", at: "405 36", lede: "The days before a period: a common dip in desire, lighter sleep, a tender chest, and a mood that repeats.", door: "A dip in desire, lighter sleep, a tender chest." },
  { group: "any", slug: "any-day", at: "754 21", lede: "What holds on every day of the month, for every body: desire that answers, pain, pleasure, lube and drinks.", door: "Desire that answers, pain, pleasure, lube and drinks." },
  { group: "hormonal", slug: "hormonal-methods", at: "548 741", lede: "On the pill, patch, ring, implant, injection or a hormonal IUD: why the names of a cycle stop fitting, and what to watch.", door: "Why the names of a cycle stop fitting." },
  { group: "perimenopause", slug: "changing-rhythm", at: "478 253.5", lede: "Perimenopause and a changing rhythm: dryness, desire, and bleeding that deserves a check.", door: "Dryness, desire, and bleeding that deserves a check." },
];
const CYCLE = new Set(["menstrual", "follicular", "ovulatory", "luteal"]);
const BULL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244/";

/** Sources that have moved since the app wrote their address down. */
const MOVED = { "https://www.cochrane.org/evidence/CD004142": "https://www.cochrane.org/evidence/CD004142_exercise-dysmenorrhoea" };
const from = (c) => `:: ${c.evidence ? `${SURE[c.evidence]} ` : ""}From [${c.source}](${MOVED[c.url] || c.url})`;
const card = (c) => `## ${c.title} {#${c.id}}\n\n${c.body}\n\n${from(c)}`;
const who = (cycle, what = "from the studies and health services named under each part") =>
  `## Who wrote this {#who}\n\nThe people who make igasm, ${what}. ${GUIDE_FOOTER} For anything about your health, ask a clinician.${cycle ? `\n\n${PREGNANCY_LINE}` : ""}`;

const pages = {};
const page = (slug, settings, ...parts) => {
  const top = Object.entries(settings).map(([k, v]) => `${k}: ${v}`).join("\n");
  pages[slug] = `---\n${top}\n---\n<!-- Written by scripts/build-learn.mjs from the app's own files. Change the words there. -->\n${parts.join("\n\n")}\n`;
};

for (const g of GROUPS) {
  const cards = guideOrder(GUIDE_CARDS.filter((c) => c.group === g.group));
  if (!cards.length) throw new Error(`no cards for ${g.group}`);
  page(
    g.slug,
    { at: g.at },
    `# ${GROUP_TITLE[g.group]}`,
    g.lede,
    `Last updated ${UPDATED}.`,
    ...(CYCLE.has(g.group) ? [`The parts of a cycle are estimated from period dates, and only about 13% of real cycles run 28 days ([Bull et al. 2019](${BULL})). Read this as gentle context for how you feel, never as a schedule.`] : []),
    ...cards.map(card),
    who(CYCLE.has(g.group)),
  );
}

page(
  "worth-knowing",
  { at: "253 585" },
  "# Things worth knowing",
  "Six well described findings about desire and cycles, each with its source. They are about people in general, never about you in particular.",
  `Last updated ${UPDATED}.`,
  ...LEARN_CARDS.map(card),
  who(false),
);
if (LEARN_CARDS.length !== 6) throw new Error("things worth knowing: the lede says six");

page(
  "before-your-appointment",
  { at: "666 366", class: "lines" },
  "# Before your appointment",
  "One page to fill in before you talk to a clinician about sex, pain or your cycle. Print it, and take it with you.",
  `Last updated ${UPDATED}.`,
  "{{print}}",
  "Clinicians hear about sex and cycles every day. In a large national survey, about 1 in 13 sexually active people with a vagina reported painful sex lasting months ([Mitchell et al. 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5638059/)). Notes made over time help: for symptoms that return before periods, a daily record over two cycles is what clinicians use ([Reilly et al. 2024](https://doi.org/10.1016/j.jad.2024.01.066)), and guidance for period pain asks them to listen to a person's own account ([NICE NG73](https://www.nice.org.uk/guidance/ng73)).",
  "## Write down",
  [
    "What is happening, in your own words.",
    "When it started, and whether it came on slowly or suddenly.",
    "How often it happens, and whether it is getting better, worse or staying the same.",
    "If there is pain: where it is, what it feels like, and whether it comes during sex, after, or at other times.",
    "If you have a cycle: whether it follows it. The dates of your last few periods help, and [this page](/learn/cycle-length/) counts the days between them.",
    "Any bleeding that is new for you, such as after sex or between periods.",
    "Medicines you take, and any hormonal method or IUD, with when you started or changed it.",
    "What makes it easier, and what makes it harder.",
    "How it affects your life, your relationship, your sleep or your mood.",
    "What you would most like to come away with: an explanation, a test, a referral, or options.",
  ].map((l) => `- ${l}`).join("\n"),
  "## Questions you might ask",
  [
    "What could be causing this, and what would help tell those apart?",
    "Is there anything I can try at home in the meantime?",
    "Should I see someone else, such as a gynaecologist, a sexual health clinic or a pelvic health physiotherapist?",
    "When should I come back if it does not get better?",
  ].map((l) => `- ${l}`).join("\n"),
  "You can bring a partner, a friend or this list, and you can ask for a different clinician if you would be more comfortable.",
  who(false, "from the studies and the guidance named above"),
);

page(
  "cycle-length",
  { at: "21 504", script: "cycles" },
  "# Your cycle length",
  "Enter the first day of your last few periods and see how long each cycle ran.",
  `Last updated ${UPDATED}.`,
  "It works out what has been, and foretells nothing. The dates never leave this page, and are gone when you close it.",
  "{{cycles}}",
  "## Reading it",
  `Only about 13% of tracked cycles run exactly 28 days, and the average across more than 600,000 cycles was about 29 ([Bull et al. 2019](${BULL})). For adults, the international gynaecology federation describes cycles of 24 to 38 days as within the usual range, with the shortest and the longest usually within 7 to 9 days of each other ([FIGO, Munro et al. 2018](https://doi.org/10.1002/ijgo.12666)).`,
  "These describe people in general. They are not a test. If your cycles often fall outside them, change a lot, or something else worries you, it is worth mentioning to a clinician. [One page to take along](/learn/before-your-appointment/) can help.",
  who(true, "from the studies named above"),
);

// The first page is for everybody first (the founder, 2 January 2027): nobody meets a period before they have said that they
// have a cycle. What is about one stands together under its own heading.
const door = (href, title, about) => `- [${title}](${href}) ${about}`;
const sets = (...names) => names.map((n) => GROUPS.find((g) => g.group === n)).map((g) => door(`/learn/${g.slug}/`, GROUP_TITLE[g.group], g.door)).join("\n");
page(
  "index",
  { at: "548 610.5" },
  "# Learn",
  "Short answers about intimacy, desire and comfort. Each says how sure it is, and where it comes from.",
  "## For everybody",
  [
    door("/desire/", "How does your desire work?", "Three questions. Your answers never leave the page."),
    sets("any"),
    door("/learn/worth-knowing/", "Things worth knowing", "Six well described findings."),
    door("/patterns/", "When is a pattern real?", "What it takes before the app says something about you."),
    door("/learn/before-your-appointment/", "Before your appointment", "One page to fill in and take along."),
  ].join("\n"),
  "## If you have a cycle",
  [door("/learn/cycle-length/", "Your cycle length", "Counts the days, on that page only."), sets("menstrual", "follicular", "ovulatory", "luteal", "hormonal", "perimenopause")].join("\n"),
  `## Who wrote this {#who}`,
  `The people who make igasm, from the studies and health services named under each answer. They are about people in general. ${GUIDE_FOOTER} For anything about your health, ask a clinician.\n\n${PREGNANCY_LINE}`,
);

for (const [slug, text] of Object.entries(pages)) {
  const m = text.split(PREGNANCY_LINE).join("").match(BANNED);
  if (m) throw new Error(`${slug}: "${m[0]}" may not be said here`);
}
for (const c of [...GUIDE_CARDS, ...LEARN_CARDS]) if (!/^https:\/\//.test(c.url)) throw new Error(`${c.id}: its source is not https`);
mkdirSync(join(SITE, "content/learn"), { recursive: true });
for (const [slug, text] of Object.entries(pages)) writeFileSync(join(SITE, "content/learn", `${slug}.md`), text);
console.log(`learn: ${Object.keys(pages).length} pages, ${GUIDE_CARDS.length + LEARN_CARDS.length} cards with their sources, last changed ${UPDATED}`);
