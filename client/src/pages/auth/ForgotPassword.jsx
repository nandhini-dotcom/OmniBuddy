import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Mail, MailCheck } from "lucide-react";
import FormField from "../../components/common/FormField.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import { requestPasswordReset } from "../../services/authService.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.trim()) return setError("Email is required");
    if (!EMAIL_PATTERN.test(email.trim())) return setError("Enter a valid email address");

    setSubmitting(true);
    setError("");
    setFormError("");

    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(getFieldErrors(err).email || "");
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand">
          <MailCheck className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">Check your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          If an account exists for <span className="font-medium text-ink">{email.trim()}</span>, a
          password reset link has been sent. The link works for 30 minutes.
        </p>

        {import.meta.env.DEV && (
          <p className="mt-4 rounded-xl bg-surface-2 p-3 text-left text-xs leading-relaxed text-ink-soft">
            <span className="font-semibold text-ink">Development mode:</span> no email is sent. The
            reset link is printed in the terminal where your server is running.
          </p>
        )}

        <Link to="/login" className="btn btn-outline mt-6">
          <ArrowLeft className="h-4 w-4" />
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-ink">Forgot your password?</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Enter your email and we will send you a link to reset it.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormAlert message={formError} />

        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
            setFormError("");
          }}
          error={error}
          disabled={submitting}
        />

        <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        <Link to="/login" className="font-semibold text-brand hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}