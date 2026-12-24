// Someone who comes by keyboard is taken to where the scene stands at rest, not to the edge of the screen.
export function reach(scene, place, at) {
  const go = (e) => {
    if (!e.target.matches(":focus-visible")) return;
    const el = place(e.target);
    if (!el) return;
    const b = el.getBoundingClientRect();
    window.scrollTo({ top: b.top + window.scrollY + b.height / 2 - window.innerHeight * at, behavior: "instant" });
  };
  scene.addEventListener("focusin", go);
  return () => scene.removeEventListener("focusin", go);
}
