// WHAT THE VISITOR HAS DONE on this visit, and nothing else: no storage, no cookies, gone when the tab closes. The words
// (React) and the lights (src/lights) read the same small object, so they can never disagree.
import { useSyncExternalStore } from "react";

const start = {
  kept: 0, // 23:41, the answer: 0 none yet, 1 Meh to 5 Wow
  raised: 0, // while the light is held: how high it stands now (0..1), 0 when nobody holds it
  opened: false, // 00:20, both sides
  part: "a", // which half of the night the big clock shows (desktop)
  sort: "cycle", // the ring: "cycle" or "weekday"
  chose: false, // the visitor sorted it by hand, so scrolling leaves it alone
  day: null, // the place under the finger on the ring, null when nobody touches it
  note: false, // a year ago tonight, opened
  sent: "", // the time a light was left on, once the address is in
  focus: "", // which email field the visitor is in
  hidden: false,
  still: false,
  plain: false, // no WebGL here: the scenes are drawn by the styles alone
};

let state = start;
const heard = new Set();

export const get = () => state;
export function set(patch) {
  let changed = false;
  for (const k in patch) if (state[k] !== patch[k]) changed = true;
  if (!changed) return;
  state = { ...state, ...patch };
  heard.forEach((f) => f(state));
}
export function listen(f) {
  heard.add(f);
  return () => heard.delete(f);
}
export const useVisit = (pick) => useSyncExternalStore(listen, () => pick(state), () => pick(start));
