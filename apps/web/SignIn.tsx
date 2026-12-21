"use client";
import { useEffect, useRef, useState } from "react";
import { cloud } from "./cloud";

import {
  authMessage,
  PasswordFields,
  newPasswordProblem,
  requestReset,
} from "./Passwords";

type Mode = "login" | "signup" | "reset";
type Mail = "signup" | "reset" | "link";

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
    [mode, setMode] = useState<Mode>("login"),
    [sent, setSent] = useState<{ email: string; kind: Mail } | null>(null),
    [unconfirmed, setUnconfirmed] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [remaining, setRemaining] = useState(0),
    [temporary, setTemporary] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const creating = mode === "signup";
  const resetting = mode === "reset";
  function switchTo(next: Mode) {
    setMode(next);
    setSent(null);
    setRemaining(0);
    setError("");
    setUnconfirmed(false);
  }
  useEffect(() => {
    if (error || sent) feedback.current?.focus();
  }, [error, sent]);
  const choose = !!saveGuest && !temporary;
  useEffect(() => {
    if (!choose && !sent) input.current?.focus();
  }, [choose, sent, mode]);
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
  async function send(action: Mode | "link" | "google", form?: FormData) {
    if (!cloud || busy || (sent && remaining)) return;
    const email = address.trim();
    if (action !== "google" && !sent && !input.current?.reportValidity())
      return;
    if (action === "signup" && form) {
      const message = newPasswordProblem(form);
      if (message) {
        setError(message);
        return;
      }
    }
    setBusy(true);
    setError("");
    setUnconfirmed(false);
    try {
      if (action === "google") {
        const { error } = await cloud.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: callback() },
        });
        if (error) throw error;
        return;
      }
      if (action === "login") {
        const { error } = await cloud.auth.signInWithPassword({
          email,
          password: String(form!.get("password")),
        });
        if (error) {
          if (error.code === "email_not_confirmed") setUnconfirmed(true);
          throw error;
        }
        return;
      }
      if (action === "signup") {
        if (form) {
          const { data, error } = await cloud.auth.signUp({
            email,
            password: String(form.get("password")),
            options: { emailRedirectTo: callback() },
          });
          // Keep the same inbox guidance for existing and new addresses.
          if (
            error &&
            error.code !== "user_already_exists" &&
            error.code !== "email_exists"
          )
            throw error;
          if (data.session) return;
        } else {
          const { error } = await cloud.auth.resend({
            type: "signup",
            email,
            options: { emailRedirectTo: callback() },
          });
          if (error) throw error;
        }
      } else if (action === "reset") {
        await requestReset(email);
      } else {
        const { error } = await cloud.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: callback() },
        });
        if (error) throw error;
      }
      setRemaining(60);
      setSent({ email, kind: action });
    } catch (e) {
      setError(
        authMessage(
          e,
          action === "login"
            ? "Couldn’t sign in. Check your email, password and connection, then try again."
            : action === "google"
              ? "Google sign-in couldn’t start. Try your email instead."
              : action === "signup"
                ? "Couldn’t complete registration. Check your email address and connection, then try again."
                : undefined,
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {problem && !sent && !error && mode === "login" && (
        <p role="alert">{problem}</p>
      )}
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
          <p role="status" ref={error ? undefined : feedback} tabIndex={-1}>
            {sent.kind === "reset" ? (
              <>
                If there’s an account for <b>{sent.email}</b>, you’ll receive a
                link to choose a new password.
              </>
            ) : sent.kind === "signup" ? (
              <>
                Check <b>{sent.email}</b> for a confirmation link. If you
                already have an account, sign in or reset your password.
              </>
            ) : (
              <>
                We sent a sign-in link to <b>{sent.email}</b>.
              </>
            )}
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
            onClick={() => void send(sent.kind)}
          >
            {busy
              ? "Sending…"
              : remaining
                ? "Resend in " + remaining + "s"
                : "Send a new link"}
          </button>
          {sent.kind !== "link" && (
            <button disabled={busy} onClick={() => switchTo("login")}>
              Back to sign in
            </button>
          )}
          <button disabled={busy} onClick={() => switchTo(mode)}>
            Use another email address
          </button>
        </div>
      ) : (
        <>
          {resetting ? (
            <p>
              Enter your account email. We’ll send a link to choose a new
              password.
            </p>
          ) : (
            <div
              className="auth-modes"
              role="group"
              aria-label="Account access"
            >
              <button
                disabled={busy}
                aria-pressed={!creating}
                onClick={() => switchTo("login")}
              >
                Sign in
              </button>
              <button
                disabled={busy}
                aria-pressed={creating}
                onClick={() => switchTo("signup")}
              >
                Create account
              </button>
            </div>
          )}
          {creating && (
            <p>
              Save your private journal and use your own photos for free.
              Confirm your email once to get started.
            </p>
          )}
          <form
            key={mode}
            className="editor auth-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send(mode, new FormData(e.currentTarget));
            }}
          >
            <label>
              Email
              <input
                ref={input}
                type="email"
                name="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={busy}
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setUnconfirmed(false);
                  setError("");
                }}
              />
            </label>
            {!resetting && (
              <PasswordFields creating={creating} disabled={busy} />
            )}
            {error && (
              <p role="alert" ref={feedback} tabIndex={-1}>
                {error}
              </p>
            )}
            {unconfirmed && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void send("signup")}
              >
                Resend confirmation email
              </button>
            )}
            <button type="submit" className="primary" disabled={busy}>
              {busy
                ? "Please wait…"
                : creating
                  ? "Create free account"
                  : resetting
                    ? "Send reset link"
                    : "Sign in with password"}
            </button>
            {mode === "login" ? (
              <>
                <button
                  type="button"
                  className="under"
                  disabled={busy}
                  onClick={() => switchTo("reset")}
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void send("link")}
                >
                  {problem ? "Send a new link" : "Email me a sign-in link"}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="under"
                disabled={busy}
                onClick={() => switchTo("login")}
              >
                Back to sign in
              </button>
            )}
          </form>
          {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" &&
            mode === "login" &&
            !temporary && (
              <button disabled={busy} onClick={() => void send("google")}>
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
      {error && (choose || sent) && (
        <p role="alert" ref={feedback} tabIndex={-1}>
          {error}
        </p>
      )}
    </>
  );
}
