import { useMemo, useState } from "react";
import { Loader2, Mail, MapPin, Save, UserRound, Languages } from "lucide-react";
import FormField from "../../components/common/FormField.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import { updateProfile } from "../../services/userService.js";
import { LANGUAGES } from "../../utils/languages.js";
import { detectTimezone, getTimezones } from "../../utils/timezones.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";
import { getInitials } from "../../utils/user.js";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user.name,
    preferredLanguage: user.preferredLanguage || "en",
    timezone: user.timezone || "UTC",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Make sure the saved timezone is always one of the options
  const zones = useMemo(() => {
    const list = getTimezones();
    return list.includes(form.timezone) ? list : [form.timezone, ...list];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  };

  const useDeviceTimezone = () => {
    setForm((current) => ({ ...current, timezone: detectTimezone() }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = form.name.trim();
    const found = {};
    if (name.length < 2) found.name = "Name must be at least 2 characters";
    else if (name.length > 60) found.name = "Name must be 60 characters or fewer";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Send only what actually changed
    const changes = {};
    if (name !== user.name) changes.name = name;
    if (form.preferredLanguage !== user.preferredLanguage) {
      changes.preferredLanguage = form.preferredLanguage;
    }
    if (form.timezone !== user.timezone) changes.timezone = form.timezone;

    if (Object.keys(changes).length === 0) {
      toast.info("No changes to save.");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const data = await updateProfile(changes);
      updateUser(data.user);
      setForm((current) => ({ ...current, name: data.user.name }));
      toast.success("Profile updated.");
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-linear-to-br from-indigo-500 to-fuchsia-500 text-xl font-bold text-white">
          {getInitials(user.name)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-bold text-ink">{user.name}</h2>
          <p className="truncate text-sm text-ink-soft">{user.email}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="card space-y-5 p-5 sm:p-6">
        <div>
          <h3 className="font-semibold text-ink">Personal details</h3>
          <p className="mt-1 text-sm text-ink-soft">
            Your language and timezone help OmniBuddy answer in the way you prefer and show
            reminder times correctly.
          </p>
        </div>

        <FormAlert message={formError} />

        <FormField
          id="name"
          name="name"
          label="Full name"
          icon={UserRound}
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          disabled={saving}
        />

        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          icon={Mail}
          value={user.email}
          hint="Your email cannot be changed here."
          readOnly
          disabled
        />

        <SelectField
          id="preferredLanguage"
          name="preferredLanguage"
          label="Preferred language"
          icon={Languages}
          value={form.preferredLanguage}
          onChange={handleChange}
          error={errors.preferredLanguage}
          disabled={saving}
        >
          {LANGUAGES.map((language) => (
            <option key={language.code} value={language.code}>
              {language.label}
            </option>
          ))}
        </SelectField>

        <div>
          <SelectField
            id="timezone"
            name="timezone"
            label="Timezone"
            icon={MapPin}
            value={form.timezone}
            onChange={handleChange}
            error={errors.timezone}
            disabled={saving}
          >
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </SelectField>
          <button
            type="button"
            onClick={useDeviceTimezone}
            disabled={saving}
            className="mt-2 text-sm font-medium text-brand hover:underline disabled:opacity-60"
          >
            Use my device timezone ({detectTimezone()})
          </button>
        </div>

        <button type="submit" disabled={saving} className="btn btn-primary btn-lg w-full sm:w-auto">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}