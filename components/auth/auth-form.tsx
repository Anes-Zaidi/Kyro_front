"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { resolveClientPostAuthDestination } from "@/lib/auth/post-auth";
import { createClient } from "@/lib/supabase/client";
import { KyroLogo } from "@/components/kyro-logo";
import { track } from "@/lib/analytics";

type AuthMode = "login" | "signup";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const nameParam = searchParams.get("name");
  const [firstName, setFirstName] = useState(nameParam ?? "");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLogin = mode === "login";
  const supabase = createClient();

  function oauthRedirectTo() {
    const url = new URL(`${window.location.origin}/auth/callback`);
    if (nextParam?.startsWith("/") && !nextParam.startsWith("//")) {
      url.searchParams.set("next", nextParam);
    }
    return url.toString();
  }

  async function handleGoogle() {
    setLoading(true);
    setError(null);
    setMessage(null);
    track(isLogin ? "login_started" : "signup_started", { method: "google" });

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: oauthRedirectTo(),
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    if (!isLogin) track("signup_started", { method: "password" });

    if (isLogin) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      track("login_completed", { method: "password" });
      const destination = await resolveClientPostAuthDestination(nextParam);
      window.location.href = destination;
    } else {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      setMessage("Check your email to confirm your account.");
      setLoading(false);
      track("signup_completed", { method: "password" });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-6 py-12 md:py-20">
      <Link href="/" className="mb-10 inline-flex w-fit">
        <KyroLogo />
      </Link>

      <div
        className="rounded-[var(--radius-card)] border border-border bg-surface p-8"
        style={{ boxShadow: "var(--shadow-lg)" }}
      >
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          {isLogin ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {isLogin
            ? "Sign in to continue with Kyro."
            : "Start organizing your life with Kyro."}
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-[var(--radius-button)] border border-border bg-surface py-3 text-sm font-medium text-text-primary transition-colors hover:border-border-hover hover:bg-bg-secondary disabled:opacity-60"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-divider" />
          <span className="text-xs text-text-muted">or</span>
          <div className="h-px flex-1 bg-divider" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="firstName"
                  className="mb-1.5 block text-sm font-medium text-text-primary"
                >
                  First name
                </label>
                <input
                  id="firstName"
                  type="text"
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-[var(--radius-input)] border border-border bg-bg px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-border-hover"
                  placeholder="Jane"
                />
              </div>

              <div>
                <label
                  htmlFor="lastName"
                  className="mb-1.5 block text-sm font-medium text-text-primary"
                >
                  Last name
                </label>
                <input
                  id="lastName"
                  type="text"
                  required
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-[var(--radius-input)] border border-border bg-bg px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-border-hover"
                  placeholder="Doe"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-text-primary"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[var(--radius-input)] border border-border bg-bg px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-border-hover"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-text-primary"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete={isLogin ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-[var(--radius-input)] border border-border bg-bg px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-border-hover"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-xl bg-success-bg px-4 py-3 text-sm text-success">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-[var(--radius-button)] bg-text-primary py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Please wait..." : isLogin ? "Sign in" : "Create account"}
          </button>

          {!isLogin && (
            <p className="text-center text-xs text-text-muted">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="underline underline-offset-2">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline underline-offset-2">
                Privacy Policy
              </Link>
              .
            </p>
          )}
        </form>

        <p className="mt-6 text-center text-sm text-text-secondary">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <Link
            href={isLogin ? "/signup" : "/login"}
            className="font-medium text-text-primary underline-offset-4 hover:underline"
          >
            {isLogin ? "Sign up" : "Sign in"}
          </Link>
        </p>
      </div>
    </div>
  );
}
