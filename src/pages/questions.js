// THE THREE QUESTIONS (/desire). The browser holds the answers and book.css shows what two of the three agree on; this adds
// the light under a chosen line, brings the next question into sight, and sends somebody the questions, never the answers.
export function questions({ $, under }) {
  const form = $(".ask");
  const sets = [...form.querySelectorAll("fieldset")];
  const found = $(".found", form);
  const said = $(".said", form);
  const calm = () => document.documentElement.classList.contains("is-still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lights = sets.map(() => under(form)); // not in the fieldset: a browser measures what floats in one from below its legend
  const told = () => {
    const picked = sets.map((s) => $("input:checked", s)?.value);
    const count = (k) => picked.filter((v) => v === k).length;
    form.dataset.found = picked.every(Boolean) ? (count("own") > 1 ? "own" : count("close") > 1 ? "close" : "both") : "";
  };
  let byKey = false;
  form.addEventListener("keydown", () => (byKey = true));
  form.addEventListener("pointerdown", () => (byKey = false));
  form.addEventListener("change", (e) => {
    const i = sets.indexOf(e.target.closest("fieldset"));
    if (i < 0) return;
    lights[i].to(e.target.nextElementSibling);
    told();
    if (byKey) return; // whoever walks through the answers with the arrow keys is not carried off
    const next = sets.find((s) => !$("input:checked", s)) || found;
    setTimeout(() => next.scrollIntoView({ block: next === found ? "center" : "start", behavior: calm() ? "auto" : "smooth" }), 420);
  });
  form.addEventListener("reset", () => {
    form.dataset.found = "";
    said.textContent = "";
    lights.forEach((l) => l.to(null));
    sets[0].scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    $("input", sets[0]).focus({ preventScroll: true });
  });
  $(".pass", form).addEventListener("click", async () => {
    const link = { title: "How does your desire work?", url: "https://igasm.in/desire/" };
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) return void (await navigator.share(link));
      await navigator.clipboard.writeText(link.url);
      said.textContent = "The link is copied. It holds the questions, not your answers.";
    } catch (e) {
      if (e?.name !== "AbortError") said.textContent = "igasm.in/desire";
    }
  });
  // a browser that kept the answers from last time gets its lights and its answer back
  sets.forEach((s, i) => $("input:checked", s) && lights[i].to($("input:checked", s).nextElementSibling));
  told();
}
