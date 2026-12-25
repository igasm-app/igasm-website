// The one thing the page asks for. No storage: on a new visit the field is always there again.
import { useRef, useState } from "react";
import { SAID, isEmail, postWaitlist } from "../lib/waitlist.js";
import { set, useVisit } from "../lib/store.js";

export default function Waitlist({ source, children }) {
  const id = `email-${source}`;
  const field = useRef(null);
  const trap = useRef(null);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const sent = useVisit((s) => s.sent);
  const here = useVisit((s) => s.focus === source);

  const done = () => {
    const now = new Date();
    set({ sent: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`, focus: "" });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    // a bot filled the hidden trap: show the answer, send nothing
    if (trap.current?.value) return done();
    const email = field.current.value.trim();
    if (!isEmail(email)) {
      setWrong(SAID.look);
      field.current.focus();
      return;
    }
    setWrong("");
    setBusy(true);
    try {
      await postWaitlist(email, source);
      done();
    } catch {
      setWrong(SAID.fail);
    }
    setBusy(false);
  };

  return (
    <form className="waitlist" data-source={source} aria-label="Join the waitlist" method="post" noValidate onSubmit={submit}>
      <noscript>
        <p className="then">
          This form needs a script. Write to <a href="mailto:admin@igasm.in">admin@igasm.in</a> instead and we will add you.
        </p>
      </noscript>
      {!sent && (
        <div className="ask">
          <div className="line" data-thread={`mail-${source}`} data-on={here ? "mail" : undefined} data-word="mail">
            <input
              ref={field}
              id={id}
              type="email"
              name="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              enterKeyHint="send"
              placeholder=" "
              aria-invalid={wrong === SAID.look ? "true" : undefined}
              aria-describedby={`note-${source}`}
              onFocus={() => set({ focus: source })}
              onBlur={() => set({ focus: "" })}
            />
            <label htmlFor={id}>Your email</label>
          </div>
          <div className="trap" aria-hidden="true">
            <label htmlFor={`trap-${source}`}>Leave this field empty</label>
            <input ref={trap} id={`trap-${source}`} type="text" name="company" tabIndex={-1} autoComplete="off" />
          </div>
          <button type="submit" className="go" disabled={busy}>
            Tell me when it opens
          </button>
        </div>
      )}
      <p className={sent ? "said done" : wrong ? "said wrong" : "said"} id={`note-${source}`} role="status" aria-live="polite">
        {sent ? SAID.ok : wrong}
      </p>
      {children}
    </form>
  );
}
