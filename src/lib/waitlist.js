// THE WAITLIST. One call, to our own server, and only when someone presses the button.
//
// Env vars take precedence, but we fall back to the hardcoded publishable key + project URL so the waitlist can NEVER
// silently break if a deploy forgets the env vars. This is safe by design: the anon "publishable" key is meant to live
// in public client code, and it can ONLY call the locked-down join_waitlist RPC (validate + dedupe + insert). It can
// never read the list back (waitlist_signup is RLS deny-all on select for anon). See the app's supabase/migrations.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://vctuxzonhjzhhmmhjuwv.supabase.co";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_m7qrehp72KtwO3E_M-VRMA_xeloUxUd";

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export const SAID = {
  ok: "You are in. Your invitation arrives before the door opens.",
  look: "That email looks off. Mind checking it has an @ and a domain?",
  fail: "Something went wrong on our end. Please try again in a moment.",
};

export async function postWaitlist(email, source) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error("waitlist endpoint not configured");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/join_waitlist`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      p_email: email,
      p_source: source || null,
      p_referrer: (typeof document !== "undefined" && document.referrer) || null,
    }),
  });
  if (!res.ok) throw new Error(`waitlist ${res.status}`);
  return true;
}
