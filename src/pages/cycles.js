// HOW LONG YOUR CYCLES WERE (/learn/cycle-length): the days between the first days you type in. Nothing is sent, nothing is
// kept, nothing is foretold.
const DAY = 864e5;

/** The lengths of the cycles between the given days ("2026-10-03", in any order), oldest first. */
export function lengths(days) {
  const at = [...new Set(days.filter(Boolean))].map((d) => Date.parse(`${d}T12:00:00Z`)).filter(Number.isFinite).sort((a, b) => a - b);
  return at.slice(1).map((d, i) => Math.round((d - at[i]) / DAY));
}
const NUMBER = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** What they say, in a sentence and the one after it. */
export function words(list) {
  if (!list.length) return ["", "Two first days are enough to see one cycle."];
  if (list.length === 1) return [`${list[0]} days.`, "One cycle, from the first day of one period to the day before the next."];
  const low = Math.min(...list);
  const high = Math.max(...list);
  const mean = Math.round((list.reduce((a, b) => a + b) / list.length) * 10) / 10;
  const all = `${list.slice(0, -1).join(", ")} and ${list.at(-1)} days.`;
  const spread = high === low ? "all the same length" : `${mean} on average, and ${high - low} ${high - low === 1 ? "day" : "days"} between the shortest and the longest`;
  return [all, `${NUMBER[list.length] || list.length} cycles, ${spread}.`];
}

export function cycles({ $, make }) {
  const form = $(".days");
  const rows = $(".rows", form);
  const [big, small] = [$(".ran", form), $(".so", form)];
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const tell = () => {
    const [a, b] = words(lengths([...rows.querySelectorAll("input")].filter((i) => i.validity.valid).map((i) => i.value)));
    big.textContent = a;
    small.textContent = b;
  };
  const add = () => {
    const n = rows.children.length + 1;
    const input = make("input", { type: "date", id: `day${n}`, max: today });
    // under a finger the whole line is the key, and it says the day itself: an iPhone shows an empty date as nothing at all
    const day = make("span", { className: "day", textContent: "choose the day" });
    day.setAttribute("aria-hidden", "true");
    const row = make("p", {}, make("label", { htmlFor: input.id, textContent: `Period ${n} began on` }), day, input);
    input.addEventListener("input", () => {
      row.className = input.value ? "has" : "";
      day.textContent = input.value ? new Date(`${input.value}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "choose the day";
    });
    rows.append(row);
    if (n >= 13) more.hidden = true;
    return input;
  };
  const more = $(".more", form);
  for (let i = 0; i < 3; i++) add();
  more.onclick = () => add().focus();
  rows.addEventListener("input", tell);
  form.addEventListener("submit", (e) => e.preventDefault());
  tell();
}
