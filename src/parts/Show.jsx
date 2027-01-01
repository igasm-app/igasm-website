// The end of the page asks for nothing (the founder, 2 January 2027: no email field). One key hands the page on: the
// phone's own share sheet, and where there is none the address is copied.
import { useEffect, useRef, useState } from "react";

const PAGE = { title: "igasm", text: "Go on, look.", url: "https://igasm.in/" };

async function copied() {
  try {
    await navigator.clipboard.writeText(PAGE.url);
    return true;
  } catch {
    // an old browser, or the one inside another app, that gives a page no clipboard
    const box = document.createElement("textarea");
    box.value = PAGE.url;
    box.readOnly = true;
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.append(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    box.remove();
    return ok;
  }
}

export default function Show() {
  const [said, setSaid] = useState("");
  const later = useRef(0);
  useEffect(() => () => clearTimeout(later.current), []);

  const show = async () => {
    // on a computer a copied address is quicker than a menu of apps
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        return await navigator.share(PAGE);
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    setSaid((await copied()) ? "Copied." : "igasm.in");
    clearTimeout(later.current);
    later.current = setTimeout(() => setSaid(""), 4000);
  };

  return (
    <div className="show">
      <button type="button" className="go" onClick={show}>
        Show someone
      </button>
      <p className="said" role="status">
        {said}
      </p>
    </div>
  );
}
