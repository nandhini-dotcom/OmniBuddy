import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, Lock, LinkIcon } from "lucide-react";
import FormField from "../../components/common/FormField.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import PasswordChecklist, {
  getPasswordError,
} from "../../components/common/PasswordChecklist.jsx";
import useToast from "../../hooks/useToast.js";
import { resetPassword } from "../../services/authService.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!token) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-500/10 text-rose-500">
          <LinkIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">Reset link is missing</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          This page needs a valid reset link. Request a new one and try again.
        </p>
        <Link to="/forgot-password" className="btn btn-primary mt-6">
          Request a new link
        </Link>
      </div>
    );
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    const passwordError = getPasswordError(form.password);
    if (passwordError) found.password = passwordError;
    if (!form.confirmPassword) found.confirmPassword = "Please confirm your password";
    else if (form.confirmPassword !== form.password) {
      found.confirmPassword = "Passwords do not match";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError("");

    try {
      await resetPassword({ token, password: form.password });
      toast.success("Password updated. Please log in with your new password.");
      navigate("/login", { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-ink">Set a new password</h1>
      <p className="mt-1 text-sm text-ink-soft">Choose a strong password you have not used before.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormAlert message={formError} />

        <div>
          <FormField
            id="password"
            name="password"
            type="password"
            label="New password"
            icon={Lock}
            placeholder="Create a new password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            disabled={submitting}
          />
          <PasswordChecklist value={form.password} />
        </div>

        <FormField
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          label="Confirm new password"
          icon={Lock}
          placeholder="Re-enter your new password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          disabled={submitting}
        />

        <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Updating..." : "Update password"}
        </button>
      </form>

      {formError.toLowerCase().includes("expired") && (
        <p className="mt-4 text-center text-sm text-ink-soft">
          <Link to="/forgot-password" className="font-semibold text-brand hover:underline">
            Request a new reset link
          </Link>
        </p>
      )}
    </div>
  );
}