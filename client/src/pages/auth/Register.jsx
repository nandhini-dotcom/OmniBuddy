import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Lock, Mail, UserRound } from "lucide-react";
import FormField from "../../components/common/FormField.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import PasswordChecklist, {
  getPasswordError,
} from "../../components/common/PasswordChecklist.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";
import { getFirstName } from "../../utils/user.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  };

  const validate = () => {
    const found = {};
    const name = form.name.trim();

    if (name.length < 2) found.name = "Name must be at least 2 characters";
    else if (name.length > 60) found.name = "Name must be 60 characters or fewer";

    if (!form.email.trim()) found.email = "Email is required";
    else if (!EMAIL_PATTERN.test(form.email.trim())) found.email = "Enter a valid email address";

    const passwordError = getPasswordError(form.password);
    if (passwordError) found.password = passwordError;

    if (!form.confirmPassword) found.confirmPassword = "Please confirm your password";
    else if (form.confirmPassword !== form.password) {
      found.confirmPassword = "Passwords do not match";
    }

    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError("");

    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success(`Account created. Welcome, ${getFirstName(user.name)}!`);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-ink">Create your account</h1>
      <p className="mt-1 text-sm text-ink-soft">Start chatting with OmniBuddy in minutes.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormAlert message={formError} />

        <FormField
          id="name"
          name="name"
          label="Full name"
          icon={UserRound}
          placeholder="Your name"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          disabled={submitting}
        />

        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          disabled={submitting}
        />

        <div>
          <FormField
            id="password"
            name="password"
            type="password"
            label="Password"
            icon={Lock}
            placeholder="Create a password"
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
          label="Confirm password"
          icon={Lock}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          disabled={submitting}
        />

        <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}