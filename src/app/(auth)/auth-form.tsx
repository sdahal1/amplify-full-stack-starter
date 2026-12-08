"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Brand } from "@/components/brand";
import { InfoIcon } from "@/components/icons";
import { backend } from "@/lib/backend";

type Mode = "sign-in" | "sign-up";

/** Only follow ?next= to a page on this site. */
function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/overview";
}

function messageFor(error: { code?: string; status?: number; message?: string }) {
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match an account.";
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Sign in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Use a password with at least 8 characters.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    case "INVALID_ORIGIN":
      return "The backend doesn't trust this site's address. Add it to trustedOrigins in amplify.jsonc.";
  }
  if (error.status === 0) return "Can't reach the backend. Check that it's running and try again.";
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
  return error.message || "Something went wrong. Try again.";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { status, refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (status === "signed-in") router.replace(next);
  }, [status, next, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "sign-up") {
        const { data, error } = await backend().auth.signUp.email({ email: email.trim(), password, name: name.trim() || undefined });
        if (error) return setError(messageFor(error));
        // With email verification turned on in amplify.jsonc, sign-up returns no session yet.
        if (!data.session) {
          setNotice("Check your email for a link to confirm your address, then sign in.");
          return;
        }
      } else {
        const { error } = await backend().auth.signIn.email({ email: email.trim(), password });
        if (error) return setError(messageFor(error));
      }
      await refresh();
      router.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const isSignUp = mode === "sign-up";
  const otherHref = `${isSignUp ? "/sign-in" : "/sign-up"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <>
      <div className="auth-mobile-brand">
        <Brand href="/" transitionTypes={["nav-back"]} />
      </div>
      <h1>{isSignUp ? "Create your account" : "Welcome back"}</h1>
      <p>{isSignUp ? "Then log what you spend and earn, and see it by category, month, or year." : "Sign in to see your spending."}</p>

      <form className="auth-form" onSubmit={submit} noValidate>
        {isSignUp ? (
          <div className="field">
            <label className="field-label" htmlFor="name">
              Name
            </label>
            <input
              id="name"
              name="name"
              className="input"
              autoComplete="name"
              placeholder="Jordan Lee…"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        ) : null}
        <div className="field">
          <label className="field-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            spellCheck={false}
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="input"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={isSignUp ? "password-hint" : undefined}
          />
          {isSignUp ? (
            <p id="password-hint" className="field-hint">
              At least 8 characters.
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="notice" role="status">
            <InfoIcon size={16} aria-hidden="true" />
            {notice}
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary btn-lg" disabled={busy || status === "unconfigured"}>
          {busy ? (isSignUp ? "Creating account…" : "Signing in…") : isSignUp ? "Create account" : "Sign in"}
        </button>

        {status === "unconfigured" ? (
          <p className="notice">
            <InfoIcon size={16} aria-hidden="true" />
            The backend isn&apos;t connected. Start the app with aws amplifygen3 local run, or deploy it.
          </p>
        ) : null}
      </form>

      <p className="auth-switch">
        {isSignUp ? "Already have an account? " : "New to Tally? "}
        <Link href={otherHref}>{isSignUp ? "Sign in" : "Create an account"}</Link>
      </p>
      <p className="notice" style={{ marginTop: 28 }}>
        <InfoIcon size={16} aria-hidden="true" />
        Tally is a demo app for learning. Don&apos;t enter real bank or card numbers.
      </p>
    </>
  );
}
