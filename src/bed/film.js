// WHAT THE PHONE SHOWS: one page of the real app for each sentence. A page is asked for one sentence before it is needed. A
// film plays once, while it is looked at, and stands at its last picture; where films may not play (Reduce Motion, a phone
// that saves power or data) that last picture stands there at once.
export function films(glass, { calm }) {
  const all = [...glass.querySelectorAll(".shot")].map((el) => ({ el, name: el.dataset.shot, film: el.dataset.film === "yes", last: el.dataset.last === "yes", video: null, here: false, over: false }));
  const spare = navigator.connection?.saveData === true;
  let now = all[0];
  let looked = true;

  const picture = (shot, src) => {
    const img = new Image(720, 1564);
    img.alt = "";
    img.decoding = "async";
    img.src = src;
    return img;
  };
  const ends = (shot) => {
    shot.over = true;
    if (!shot.last || shot.ended) return;
    shot.ended = picture(shot, `/film/${shot.name}-last.webp`);
    shot.el.append(shot.ended);
  };
  const bring = (shot) => {
    if (!shot || shot.here) return;
    shot.here = true;
    if (!shot.el.querySelector("img")) shot.el.append(picture(shot, `/film/${shot.name}.webp`));
    if (!shot.film) return;
    if (calm.matches || spare) return ends(shot);
    const v = (shot.video = document.createElement("video"));
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.disablePictureInPicture = true;
    v.disableRemotePlayback = true;
    v.preload = "auto";
    v.width = 720;
    v.height = 1564;
    // it is laid over its first picture only once it has one of its own
    v.addEventListener("playing", () => v.classList.add("on"), { once: true });
    v.addEventListener("ended", () => (shot.over = true));
    v.addEventListener("error", () => ends(shot));
    v.src = `/film/${shot.name}.mp4`;
    shot.el.append(v);
  };
  const play = () => {
    const v = now.video;
    if (!v || now.over) return;
    if (!looked) return v.pause();
    v.play()?.catch((e) => e.name !== "AbortError" && ends(now));
  };
  return {
    /** The page for this sentence; `ahead`: make the next one ready as well. */
    show(name, ahead) {
      const i = all.findIndex((s) => s.name === name);
      if (i < 0) return;
      bring(all[i]);
      if (ahead) bring(all[i + 1]);
      if (all[i] === now) return;
      now.video?.pause();
      now = all[i];
      for (const s of all) s.el.classList.toggle("on", s === now);
      play();
    },
    /** Whether anybody can see it. */
    look(yes) {
      if (looked === yes) return;
      looked = yes;
      play();
    },
  };
}
