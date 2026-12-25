// THE EXAMPLE. Nobody's real nights: a small invented log that every scene of the page draws from, so the month, the
// ring, the weekdays and the year all tell one story. The dates are real (counted from today), the nights are not, and
// the page says so. Pure: no DOM, no network, same answer for the same day.

export const WORDS = ["", "Meh", "Okay", "Good", "Great", "Wow"];
/** An answer as light, as the app does it (features/art/profile.ts strengthOf): the lowest still shines. */
export const strengthOf = (rating) => 0.34 + ((Math.min(5, Math.max(1, rating)) - 1) / 4) * 0.62;

export const CYCLE = 28;
/** Today is day 15 of the example cycle, the bottom of the ring. */
export const TODAY = 15;
export const PERIOD = 5;
const DAY = 86400000;

/** Three cycles, by cycle day: [this one, the one before, the one before that]. 0 is a day with nothing kept. */
export const NIGHTS = {
  2: [2, 0, 0],
  3: [0, 2, 0],
  5: [0, 0, 3],
  6: [3, 0, 0],
  7: [0, 3, 0],
  8: [0, 0, 2],
  9: [4, 0, 0],
  10: [0, 4, 3],
  11: [4, 0, 4],
  12: [0, 5, 0],
  13: [5, 0, 4],
  14: [0, 4, 5],
  15: [4, 0, 4],
  16: [0, 4, 0],
  18: [0, 0, 3],
  19: [0, 2, 0],
  21: [0, 0, 1],
  22: [0, 0, 2],
  23: [0, 0, 2],
  24: [0, 3, 0],
  25: [0, 1, 0],
  26: [0, 0, 2],
  27: [0, 1, 0],
};

/** Monday 0 to Sunday 6. */
export const weekdayOf = (date) => (date.getDay() + 6) % 7;
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Every kept night: cycle day, how long ago, rating, weekday (0 Monday). `tonight` is the visitor's own answer. */
export function nightsFor(today = new Date(), tonight = 4) {
  const wd = weekdayOf(today);
  const out = [];
  for (const [d, r] of Object.entries(NIGHTS)) {
    r.forEach((rating, back) => {
      if (!rating) return;
      const day = +d;
      const ago = TODAY - day + back * CYCLE;
      if (ago < 0) return;
      out.push({ day, back, ago, rating: ago === 0 ? tonight : rating, weekday: (((wd - ago) % 7) + 7) % 7 });
    });
  }
  return out.sort((a, b) => b.ago - a.ago);
}

/** Five weeks that end with this one: a full page on any day of the month. */
export function monthOf(today = new Date()) {
  const wd = weekdayOf(today);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 28 - wd, 12);
  return Array.from({ length: 35 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
    const ago = 28 + wd - i;
    return { i, date, ago, num: date.getDate(), first: date.getDate() === 1 };
  });
}

/** The cycle day of a day `ago` days back (this cycle and the ones before it). */
export const cycleDay = (ago) => ((((TODAY - 1 - ago) % CYCLE) + CYCLE) % CYCLE) + 1;

/** Nights as words, the oldest first: "Great" / "Great, both times" / "Good, then great" / "Okay, great, okay, good". */
export function saying(ratings) {
  const words = ratings.map((r, i) => (i ? WORDS[r].toLowerCase() : WORDS[r]));
  if (words.length < 2) return words[0] || "";
  const two = words.length === 2;
  if (ratings.every((r) => r === ratings[0])) return `${words[0]}, ${two ? "both times" : "every time"}`;
  return words.join(two ? ", then " : ", ");
}

/** What the ring says for a day of the cycle, and for a day of the week (0 Monday). */
export const wordsOn = (day, tonight = 4) => saying(nightsFor(new Date(), tonight).filter((n) => n.day === day).map((n) => n.rating));
export const wordsOnWeekday = (weekday, tonight = 4) => saying(nightsFor(new Date(), tonight).filter((n) => n.weekday === weekday).map((n) => n.rating));

export const phaseWord = (day) => (day <= PERIOD ? "Period" : day < 12 ? "After your period" : day <= 17 ? "Mid-cycle, estimated" : "Before your period");

const hash = (n) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Thirteen months down one page: this one in front, the same month a year ago at the back. The newest three cycles are
 * the nights above; before them the example goes on by itself. Each month: { name, year, days, nights: [{ at, s }] }.
 */
export function yearOf(today = new Date(), tonight = 4) {
  const known = new Map(nightsFor(today, tonight).map((n) => [n.ago, n.rating]));
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12).getTime();
  const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate(), 12);
  const out = [];
  for (let k = 0; k <= 12; k++) {
    const first = new Date(today.getFullYear(), today.getMonth() - k, 1, 12);
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const nights = [];
    for (let d = 1; d <= days; d++) {
      const date = new Date(first.getFullYear(), first.getMonth(), d, 12);
      const ago = Math.round((t0 - date.getTime()) / DAY);
      if (ago < 0) continue;
      let rating = known.get(ago) || 0;
      if (ago >= 70) {
        const c = cycleDay(ago);
        const near = Math.exp(-((c - 13.5) ** 2) / 26);
        const r = hash(ago * 7 + 3);
        if (r < 0.1 + 0.42 * near) rating = 1 + Math.min(4, Math.floor(hash(ago * 13 + 5) * 2.4 + near * 2.6));
      }
      if (k === 12 && d === yearAgo.getDate()) rating = 5;
      if (rating) nights.push({ d, at: (d - 0.5) / 31, rating, s: strengthOf(rating), ago });
    }
    out.push({ k, name: first.toLocaleDateString("en-GB", { month: "long" }), year: first.getFullYear(), days, nights });
  }
  return out;
}

export const longDate = (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
