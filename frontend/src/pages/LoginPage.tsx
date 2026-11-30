import { useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../lib/errors";

type Mode = "signin" | "register";

const BENEFITS = [
  "Save the currency pairs you follow",
  "Get an alert when a rate crosses your target",
  "Reference rates from Bank Indonesia and the ECB",
];

const inputClass =
  "h-12 rounded-xl border border-line bg-surface px-4 outline-none focus:border-primary";
const labelClass = "text-sm font-semibold text-muted";

function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true">
      <rect width="32" height="32" rx="9" className={inverted ? "fill-white" : "fill-primary"} />
      <path
        d="M16 7 L25 23 H7 Z"
        fill="none"
        strokeWidth="2.2"
        strokeLinejoin="round"
        className={inverted ? "stroke-primary" : "stroke-white"}
      />
      <path d="M16 9 L16 23" stroke="#C4B5FD" strokeWidth="1.6" />
    </svg>
  );
}

export function LoginPage() {
  const { user, isLoading, login, register } = useAuth();
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get("mode") === "register" ? "register" : "signin";
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const redirectTo = from?.startsWith("/") ? from : "/dashboard";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Signed-in users go back to the page they came from, or to My Dashboard.
  if (!isLoading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  function switchMode(next: Mode) {
    setParams(next === "register" ? { mode: "register" } : {}, {
      replace: true,
      state: location.state,
    });
    setError(null);
  }

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === "register") {
        await register({ full_name: fullName, email, password });
      } else {
        await login({ email, password });
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setIsSubmitting(false);
    }
  }

  const isRegister = mode === "register";

  return (
    <div className="grid min-h-screen bg-background text-ink lg:grid-cols-2">
      <section
        aria-label="About RateGlass"
        className="hidden flex-col justify-between gap-10 bg-primary p-12 text-white lg:flex"
      >
        <Link to="/" className="flex items-center gap-2.5 text-xl font-bold">
          <BrandMark inverted />
          RateGlass
        </Link>

        <div className="flex max-w-md flex-col gap-4">
          <h1 className="text-5xl leading-tight font-bold tracking-tight">
            Exchange rates, crystal clear.
          </h1>
          <p className="text-lg text-white/80">
            Create a free account to save the pairs you follow and set rate alerts.
          </p>
        </div>

        <ul className="flex flex-col gap-3">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12l5 5L19 7" />
                </svg>
              </span>
              {benefit}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Account" className="flex items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-md flex-col gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-xl font-bold lg:hidden">
            <BrandMark />
            RateGlass
          </Link>

          <div role="tablist" aria-label="Account" className="flex gap-1 rounded-xl bg-soft p-1">
            {(["signin", "register"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={mode === item}
                onClick={() => switchMode(item)}
                className={`h-11 flex-1 rounded-lg text-sm font-semibold transition-colors ${
                  mode === item ? "bg-surface text-primary-dark" : "text-muted hover:text-ink"
                }`}
              >
                {item === "signin" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <h2 className="text-3xl font-bold tracking-tight">
              {isRegister ? "Create your account" : "Welcome back"}
            </h2>
            <p className="text-muted">
              {isRegister
                ? "Free. Save pairs and set rate alerts."
                : "Sign in to see your favorites and alerts."}
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
            className="flex flex-col gap-4"
          >
            {isRegister && (
              <div className="flex flex-col gap-2">
                <label htmlFor="auth-name" className={labelClass}>
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  placeholder="Your name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className={inputClass}
                />
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="auth-email" className={labelClass}>
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="auth-password" className={labelClass}>
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                minLength={isRegister ? 8 : undefined}
                maxLength={72}
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputClass}
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-down/10 px-4 py-3 text-sm text-down">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 rounded-xl bg-primary font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
            >
              {isSubmitting
                ? isRegister
                  ? "Creating account..."
                  : "Signing in..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <p className="text-center text-sm text-muted">
            RateGlass shows reference rates only. It never asks for bank or card details.
          </p>
        </div>
      </section>
    </div>
  );
}
