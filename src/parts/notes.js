// UNDER THE COVERS THE TAB IS A PAGE OF NOTES: what Hide does to everything that is not the cloth, on every page alike.
const PLAIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='6' y='3' width='20' height='26' rx='3' fill='%23f4f1ea'/%3E%3Cpath d='M10 10h12M10 15h12M10 20h8' stroke='%239a958c' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E";

/** Covers the page: another name and another icon in the tab, and no way into `parts` for a key or a voice. Gives back what uncovers it. */
export function cover(parts) {
  const root = document.documentElement;
  const title = document.title;
  const icons = [...document.querySelectorAll("link[rel='icon']")].map((el) => [el, el.getAttribute("href"), el.getAttribute("type")]);
  root.classList.add("is-hidden");
  document.title = "Notes";
  for (const [el] of icons) {
    el.setAttribute("type", "image/svg+xml");
    el.setAttribute("href", PLAIN);
  }
  const had = parts.some((p) => p.contains(document.activeElement)) ? document.activeElement : null;
  had?.blur();
  for (const p of parts) p.inert = true;
  return () => {
    root.classList.remove("is-hidden");
    document.title = title;
    for (const [el, href, type] of icons) {
      if (type) el.setAttribute("type", type);
      else el.removeAttribute("type");
      el.setAttribute("href", href);
    }
    for (const p of parts) p.inert = false;
    had?.focus({ preventScroll: true });
  };
}

/** The eye, as it is drawn on every page. */
export const EYE = { lid: "M3.2 14.2C5.9 9.6 9.7 7.3 14 7.3s8.1 2.3 10.8 6.9c-2.7 4.5-6.5 6.7-10.8 6.7S5.9 18.7 3.2 14.2Z", iris: [14, 14.1, 3.7], shut: "M5.4 5.2 22.8 23.2" };
/** And the mark that holds the moving picture still. */
export const HOLDS = { on: "M5 3.200v9.600L12.6 8Z", off: "M4.4 3.200h2.300v9.600H4.400zM9.3 3.200h2.300v9.600H9.300z" };
