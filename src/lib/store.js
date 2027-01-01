// WHAT THE VISITOR HAS DONE on this visit, and nothing else: no storage, no cookies, gone when the tab closes. The words
// (React) and the bed (src/bed) read the same small object, so they can never disagree.
import { useSyncExternalStore } from "react";

const start = {
  hidden: false, // the covers are over the whole page
  still: false, // the moving picture is held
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
