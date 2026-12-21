"use client";
import { useEffect, useRef, useState } from "react";
import { cloud } from "./cloud";

export function authMessage(error: unknown) {
  const e = error as { status?: number; code?: string };
  if (e?.status === 429 || e?.code?.includes("rate_limit"))
    return "Too many requests. Wait a few minutes before trying again.";
  if (e?.code === "email_address_invalid" || e?.code === "validation_failed")
    return "Check the spelling of your email address.";
  return "We couldn’t send the link. Check your connection and try again.";
}

export function SignIn({
  problem,
  saveGuest,
  hasGuest,
}: {
  problem: string;
  saveGuest?: () => Promise<boolean>;
  hasGuest: boolean;
}) {
  const [address, setAddress] = useState(""),
    [sent, setSent] = useState<{ email: string } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [remaining, setRemaining] = useState(0),
    [temporary, setTemporary] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const choose = !!saveGuest && !temporary;
  useEffect(() => {
    if (!choose && !sent) input.current?.focus();
  }, [choose, sent]);
  useEffect(() => {
    if (!sent) return;
    const until = Date.now() + 60000;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setRemaining(left);
      if (!left) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [sent]);
  function callback() {
    // Only remember the screen. No identifiers, file contents or addresses.
    try {
      if (/^#(demo\/)?(overview|recaps|explore|goals)$/.test(location.hash))
        sessionStorage.setItem("mby-return", location.hash);
      else sessionStorage.removeItem("mby-return");
      if (hasGuest && !temporary) sessionStorage.setItem("mby-guest", "yes");
      else sessionStorage.removeItem("mby-guest");
    } catch {
      /* Private browser storage may be blocked. */
    }
    return location.origin + location.pathname;
  }
  async function send(google = false) {
    if (!cloud || busy || (sent && remaining)) return;
    setBusy(true);
    setError("");
    try {
      if (google) {
        const { error } = await cloud.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: callback() },
        });
        if (error) throw error;
      } else {
        const email = address.trim();
        const { error } = await cloud.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: callback() },
        });
        if (error) throw error;
        setRemaining(60);
        setSent({ email });
      }
    } catch (e) {
      setError(
        google
          ? "Google sign-in couldn’t start. Try the email link instead."
          : authMessage(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>Sign in or create an account</h2>
      {problem && !sent && <p role="alert">{problem}</p>}
      {choose ? (
        <div className="editor">
          <p>
            Your guest journal is separate. Save it in this browser if you want
            to return after closing the tab. Nothing will be uploaded.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              if (!(await saveGuest()))
                setError(
                  "Couldn’t save here. Keep this tab open or download your journal below.",
                );
              setBusy(false);
            }}
          >
            Keep this journal on this device
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setTemporary(true);
              setError("");
            }}
          >
            Keep it in this tab only
          </button>
        </div>
      ) : sent ? (
        <div className="editor">
          <p role="status">
            We sent a sign-in link to <b>{sent.email}</b>.
          </p>
          <p>
            Open the newest link in this browser. Check your spam folder if it
            hasn’t arrived. Each link works once.
          </p>
          {hasGuest && (
            <p>Keep this tab open to return to your guest journal.</p>
          )}
          <button
            className="primary"
            disabled={busy || remaining > 0}
            onClick={() => void send()}
          >
            {busy
              ? "Sending…"
              : remaining
                ? "Resend in " + remaining + "s"
                : "Send a new link"}
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setSent(null);
              setRemaining(0);
              setError("");
            }}
          >
            Use another email address
          </button>
        </div>
      ) : (
        <>
          <p>
            Use your own photos and save a private journal. Your first email
            link creates a free account. No password needed.
          </p>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label>
              Email
              <input
                ref={input}
                type="email"
                autoComplete="email"
                required
                disabled={busy}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy
                ? "Sending…"
                : problem
                  ? "Send a new link"
                  : "Email me a sign-in link"}
            </button>
          </form>
          {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" &&
            !temporary && (
              <button disabled={busy} onClick={() => void send(true)}>
                Continue with Google
              </button>
            )}
          <details>
            <summary>Can’t access your inbox?</summary>
            <p>
              Recover access with your email provider. If you’re still signed in
              on another device, download your journal there before signing out.
              A different email opens a separate account.
            </p>
          </details>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
