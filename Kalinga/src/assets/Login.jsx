import { useState } from "react";

const fieldClass = (hasError) =>
  [
    "mt-2 block w-full rounded-lg border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900",
    "outline-none transition focus:bg-white focus:ring-2",
    hasError
      ? "border-red-500 focus:border-red-500 focus:ring-red-500/25"
      : "border-slate-200 focus:border-blue-900 focus:ring-blue-900/25",
  ].join(" ");

export default function Login({ onLogin, onChatToCounselor }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (!identifier.trim()) next.identifier = "Enter your username, mobile number, or email.";
    if (!password) next.password = "Enter your password.";
    return next;
  }

  function handleIdentifierChange(e) {
    setIdentifier(e.target.value);
    if (errors.identifier) {
      setErrors((prev) => ({ ...prev, identifier: undefined }));
    }
    if (formError) setFormError("");
  }

  function handlePasswordChange(e) {
    setPassword(e.target.value);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (formError) setFormError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await onLogin?.({ identifier: identifier.trim(), password });
    } catch (err) {
      setFormError(err?.message || "We couldn't sign you in. Check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[1200px] items-start gap-5 px-6 py-6 lg:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSubmit} noValidate className="pt-3">
          <div>
            <label htmlFor="identifier" className="block text-sm font-semibold text-slate-900">
              Username, mobile, or email
            </label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={handleIdentifierChange}
              disabled={submitting}
              aria-invalid={Boolean(errors.identifier)}
              aria-describedby={errors.identifier ? "identifier-error" : undefined}
              className={fieldClass(errors.identifier)}
            />
            {errors.identifier && (
              <p id="identifier-error" className="mt-1.5 text-xs text-red-600">
                {errors.identifier}
              </p>
            )}
          </div>

          <div className="mt-4">
            <label htmlFor="password" className="block text-sm font-semibold text-slate-900">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={handlePasswordChange}
                disabled={submitting}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "password-error" : undefined}
                className={`${fieldClass(errors.password)} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={submitting}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 transition hover:text-slate-800 focus:outline-none"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="mt-1.5 text-xs text-red-600">
                {errors.password}
              </p>
            )}
          </div>

          {formError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-5 py-2.5 text-base font-semibold text-amber-700 transition hover:bg-amber-100 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-4 text-sm leading-relaxed text-slate-500">
          Parent accounts are issued by the San Roque Elementary School Guidance Office during PTA
          meetings or through official SMS.
        </p>
      </section>

      <aside className="rounded-xl border border-l-4 border-slate-200 border-l-amber-500 bg-white p-5 shadow-sm">
        <h2 className="border-b border-slate-200 pb-3 text-lg font-semibold text-slate-900">
          Are you a pupil?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          No login, no name needed. Scan the QR poster outside the Guidance Room or start here.
        </p>
        <button
          type="button"
          onClick={onChatToCounselor}
          className="mt-6 rounded-lg bg-blue-900 px-5 py-3 text-base font-semibold text-white transition hover:bg-blue-800 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          Chat to counselor
        </button>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-slate-500">
          Handled under the DepEd Child Protection Policy (DO 40, s. 2012) and the Data Privacy Act
          (RA 10173).
        </p>
      </aside>
    </div>
  );
}