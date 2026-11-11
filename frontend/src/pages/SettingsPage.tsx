import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import { useChangePassword, useDeleteAccount, useUpdateProfile } from "../hooks/useAccount";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../lib/errors";
import { PROVIDERS } from "../lib/providers";
import type { ProfileUpdateInput, RateProvider, User } from "../lib/types";
import { getInitials } from "../lib/user";

const MIN_PASSWORD_LENGTH = 8;

const INPUT_CLASS =
  "h-12 rounded-xl border border-line bg-background px-4 outline-none focus:border-primary";

type FormMessageProps = {
  tone: "error" | "success";
  children: ReactNode;
};

function FormMessage({ tone, children }: FormMessageProps) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm ${
        tone === "error" ? "bg-down/10 text-down" : "bg-up/10 text-up"
      }`}
    >
      {children}
    </p>
  );
}

function ProfileForm({ user }: { user: User }) {
  const updateProfile = useUpdateProfile();

  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [provider, setProvider] = useState<RateProvider>(user.default_provider);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Only send the fields that actually changed.
  const changes: ProfileUpdateInput = {};
  if (fullName.trim() !== user.full_name) changes.full_name = fullName.trim();
  if (email.trim().toLowerCase() !== user.email) changes.email = email.trim();
  if (provider !== user.default_provider) changes.default_provider = provider;
  const hasChanges = Object.keys(changes).length > 0;

  function resetForm() {
    setFullName(user.full_name);
    setEmail(user.email);
    setProvider(user.default_provider);
    setError(null);
  }

  async function handleSubmit() {
    setError(null);
    setSaved(false);
    if (fullName.trim() === "") {
      setError("Enter your full name.");
      return;
    }

    try {
      const updated = await updateProfile.mutateAsync(changes);
      setFullName(updated.full_name);
      setEmail(updated.email);
      setProvider(updated.default_provider);
      setSaved(true);
    } catch (error) {
      setError(getErrorMessage(error));
    }
  }

  return (
    <form 
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
      className="flex flex-col gap-6"
    >
      <section
        aria-labelledby="profile-heading"
        className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6" 
      >
        <h2 id="profile-heading" className="text-xl font-bold">
          Profile
        </h2>

        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-soft text-xl font-bold text-primary-dark">
            {getInitials(user.full_name)}
          </span>
          <span className="flex min-w-0 flex-col">
            <strong className="truncate text-lg">{user.full_name}</strong>
            <span className="truncate text-sm text-muted">{user.email}</span>
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="settings-name" className="text-sm font-semibold text-muted">
              Full name
            </label>
            <input
              id="settings-name"
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className={INPUT_CLASS} 
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="settings-email" className="text-sm font-semibold text-muted">
              Email
            </label>
            <input
              id="settings-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={INPUT_CLASS} 
            />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="preferences-heading"
        className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6" 
      >
        <h2 id="preferences-heading" className="text-xl font-bold">
          Preferences
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            <span id="settings-provider-label" className="font-semibold">
              Default rate source
            </span>
            <span className="text-sm text-muted">Used on your dashboard and for new alerts</span>
          </div>
          <div
            role="group"
            aria-labelledby="settings-provider-label"
            className="flex gap-1 rounded-xl bg-soft p-1" 
          >
            {PROVIDERS.map((item) => (
              <button
                key={item.code}
                type="button"
                aria-pressed={provider === item.code}
                onClick={() => setProvider(item.code)}
                className={`h-10 rounded-lg px-4 text-sm font-semibold transition-colors ${
                  provider === item.code
                    ? "bg-surface text-primary-dark"
                    : "text-muted hover:text-ink"
                }`} 
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <div className="flex flex-col">
            <span className="font-semibold">Home currency</span>
            <span className="text-sm text-muted">Rates are shown against this currency</span>
          </div>
          <span className="rounded-xl border border-line bg-background px-4 py-2.5 text-sm font-semibold">
            IDR · Indonesian Rupiah
          </span>
        </div>
      </section>

      {error && <FormMessage tone="error">{error}</FormMessage>}
      {saved && !hasChanges && (
        <FormMessage tone="success">Your settings have been saved.</FormMessage>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={!hasChanges || updateProfile.isPending}
          onClick={resetForm}
          className="h-12 rounded-xl border border-line px-5 font-semibold text-muted hover:bg-soft hover:text-ink disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"

          disabled={!hasChanges || updateProfile.isPending}
          className="h-12 rounded-xl bg-primary px-5 font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-50" 
        >
          {updateProfile.isPending ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function PasswordSection() {
  const changePassword = useChangePassword();

  const [isOpen, setIsOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  function closeForm() {
    setIsOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
  }

  async function handleSubmit() {
    setError(null);
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`New password must have at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      await changePassword.mutateAsync({
        current_password: currentPassword,
        new_password: newPassword,
      });
      closeForm();
      setChanged(true);
    } catch (error) {
      setError(getErrorMessage(error));
    }
  }

  return (
    <section
      aria-labelledby="password-heading"
      className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 id="password-heading" className="text-xl font-bold">
            Password
          </h2>
          <span className="text-sm text-muted">Use at least {MIN_PASSWORD_LENGTH} characters.</span>
        </div>
        {!isOpen && (
          <button
            type="button"
            onClick={() => {
              setChanged(false);
              setIsOpen(true);
            }}
            className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-soft"
          >
            Change password
          </button>
        )}
      </div>

      {changed && <FormMessage tone="success">Your password has been changed.</FormMessage>}

      {isOpen && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="current-password" className="text-sm font-semibold text-muted">
              Current password
            </label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="new-password" className="text-sm font-semibold text-muted">
                New password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className={INPUT_CLASS} 
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="confirm-password" className="text-sm font-semibold text-muted">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {error && <FormMessage tone="error">{error}</FormMessage>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="h-11 rounded-xl border border-line px-4 font-semibold text-muted hover:bg-soft hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={changePassword.isPending}
              className="h-11 rounded-xl bg-primary px-4 font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-60" 
            >
              {changePassword.isPending ? "Saving..." : "Update password"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function DeleteAccountSection() {
  const navigate = useNavigate();
  const deleteAccount = useDeleteAccount();

  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function closeForm() {
    setIsOpen(false);
    setPassword("");
    setError(null);
  }

  async function handleSubmit() {
    setError(null);
    try {
      await deleteAccount.mutateAsync({ password });
      navigate("/", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    }
  }

  return (
    <section
      aria-labelledby="delete-heading"
      className="flex flex-col gap-5 rounded-3xl border border-down/30 bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 id="delete-heading" className="text-xl font-bold text-down">
            Delete account
          </h2>
          <span className="text-sm text-muted">
            Removes your favorites, alerts and notifications for good.
          </span>
        </div>
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="rounded-lg border border-down/40 px-4 py-2 text-sm font-semibold text-down hover:bg-down/10" 
          >
            Delete account
          </button>
        )}
      </div>

      {isOpen && (
        <form 
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="delete-password" className="text-sm font-semibold text-muted">
              Enter your password to confirm
            </label>
            <input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={INPUT_CLASS} 
            />
          </div>

          {error && <FormMessage tone="error">{error}</FormMessage>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="h-11 rounded-xl border border-line px-4 font-semibold text-muted hover:bg-soft hover:text-ink" 
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleteAccount.isPending}
              className="h-11 rounded-xl bg-down px-4 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60" 
            >
              {deleteAccount.isPending ? "Deleting..." : "Delete my account"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function SettingsPage() {
  const { user } = useAuth();

  // RequireAuth guarantees a user; this only satisfies the type checker.
  if (!user) return null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Profile and settings</h1>
        <p className="text-muted">Manage your account and how RateGlass shows rates.</p>
      </div>

      <ProfileForm key={user.id} user={user} />
      <PasswordSection />
      <DeleteAccountSection />
    </div>
  );
}