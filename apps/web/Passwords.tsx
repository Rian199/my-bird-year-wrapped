"use client";
import { useState, useRef, useId, useEffect } from "react";
import { sitePath } from "../../packages/core/app-address";
import { cloud } from "./cloud";

export const minimumPasswordLength = 12;

export function authMessage(
  error: unknown,
  fallback = "We couldn’t send the link. Check your connection and try again.",
) {
  const e = error as { status?: number; code?: string };
  if (e?.code === "over_email_send_rate_limit")
    return "Account emails have reached their limit. Try again later, sign in with your password or continue as a guest.";
  if (e?.status === 429 || e?.code?.includes("rate_limit"))
    return "Too many requests. Wait a few minutes before trying again.";
  switch (e?.code) {
    case "email_address_invalid":
      return "Check the spelling of your email address.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox and spam folder, or request a new confirmation email.";
    case "weak_password":
      return "Choose a stronger password. Try a longer phrase you haven’t used elsewhere.";
    case "same_password":
      return "Choose a password different from the one you use now.";
    case "invalid_credentials":
      return "Check your email and password, or use Forgot password to set a new one.";
    case "signup_disabled":
      return "New accounts are currently unavailable. You can still use a guest journal.";
    case "reauthentication_needed":
    case "session_not_found":
    case "session_expired":
      return "Request a fresh password reset email and open the newest link.";
    default:
      return fallback;
  }
}

export async function requestReset(email: string) {
  const { error } = await cloud!.auth.resetPasswordForEmail(email, {
    // The journal hosts the reset form, including requests from the photo portal.
    redirectTo: location.origin + sitePath("/"),
  });
  if (error) throw error;
}

export function PasswordFields({
  creating,
  disabled,
}: {
  creating: boolean;
  disabled: boolean;
}) {
  const [visible, show] = useState(false);
  const hint = useId();
  return (
    <>
      <label>
        {creating ? "New password" : "Password"}
        <input
          name="password"
          type={visible ? "text" : "password"}
          required
          disabled={disabled}
          autoComplete={creating ? "new-password" : "current-password"}
          minLength={creating ? minimumPasswordLength : undefined}
          aria-describedby={creating ? hint : undefined}
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      {creating && (
        <>
          <small id={hint} className="password-hint">
            Use at least {minimumPasswordLength} characters. A few unrelated
            words work well.
          </small>
          <label>
            Confirm password
            <input
              name="confirm"
              type={visible ? "text" : "password"}
              required
              disabled={disabled}
              autoComplete="new-password"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
        </>
      )}
      <label className="check show-password">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => show(e.target.checked)}
        />
        Show password
      </label>
    </>
  );
}

export function newPasswordProblem(form: FormData) {
  const password = String(form.get("password") ?? "");
  if (Array.from(password).length < minimumPasswordLength)
    return (
      "Use at least " + minimumPasswordLength + " characters for your password."
    );
  if (password !== form.get("confirm"))
    return "The passwords don’t match. Please enter the same password twice.";
  return "";
}

export function PasswordRequest({ email }: { email: string }) {
  const [sent, setSent] = useState(false),
    [error, report] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <details>
      <summary>Set or change password</summary>
      <p>
        We’ll send a link to <strong>{email}</strong> to verify it’s you. You’ll
        keep the same journal.
      </p>
      {error && <p role="alert">{error}</p>}
      {sent ? (
        <p role="status">
          Check your inbox and spam folder. Open the newest link to choose a
          password.
        </p>
      ) : (
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            report("");
            try {
              await requestReset(email);
              setSent(true);
            } catch (e) {
              report(authMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Sending…" : "Email me a password reset link"}
        </button>
      )}
    </details>
  );
}

export function ChoosePassword({
  email,
  done,
}: {
  email: string;
  done: () => void;
}) {
  const [error, report] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    form.current
      ?.querySelector<HTMLInputElement>('input[name="password"]')
      ?.focus();
  }, []);
  useEffect(() => {
    if (saved || error) message.current?.focus();
  }, [error, saved]);
  if (saved)
    return (
      <>
        <p role="status" ref={message} tabIndex={-1}>
          Your password has been saved. Next time, sign in with {email} and your
          new password.
        </p>
        <button className="primary" onClick={done}>
          Continue to my account
        </button>
      </>
    );
  return (
    <form
      ref={form}
      className="editor auth-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !cloud) return;
        const data = new FormData(e.currentTarget);
        const problem = newPasswordProblem(data);
        if (problem) {
          report(problem);
          return;
        }
        setBusy(true);
        report("");
        try {
          const {
            data: { user },
            error: check,
          } = await cloud.auth.getUser();
          if (check || user?.email !== email) {
            report(
              "This session has changed. Request a new password reset link.",
            );
            return;
          }
          const { error } = await cloud.auth.updateUser({
            password: String(data.get("password")),
          });
          if (error) throw error;
          setSaved(true);
        } catch (e) {
          report(
            authMessage(
              e,
              "Couldn’t save your password. Check your connection or request a new reset link.",
            ),
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        Choose a password for <strong>{email}</strong>.
      </p>
      <input type="hidden" autoComplete="username" value={email} />
      <PasswordFields creating disabled={busy} />
      {error && (
        <p role="alert" ref={message} tabIndex={-1}>
          {error}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "Saving…" : "Save password"}
      </button>
      <button type="button" disabled={busy} onClick={done}>
        Cancel
      </button>
    </form>
  );
}
