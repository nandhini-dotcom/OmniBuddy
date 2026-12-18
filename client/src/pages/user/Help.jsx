import { useState } from "react";
import { Loader2, LifeBuoy, Send } from "lucide-react";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import FormField from "../../components/common/FormField.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import useFetch from "../../hooks/useFetch.js";
import useToast from "../../hooks/useToast.js";
import { createSupportRequest, listMyRequests } from "../../services/supportService.js";
import { formatRelative } from "../../utils/dates.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const CATEGORIES = [
  { value: "general", label: "General question" },
  { value: "bug", label: "Something is not working" },
  { value: "account", label: "My account" },
  { value: "platform", label: "Telegram or another platform" },
  { value: "abuse_report", label: "Report abuse or a safety problem" },
];

const STATUS_LABELS = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

export default function Help() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => listMyRequests(), []);

  const [form, setForm] = useState({ category: "general", subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    if (form.subject.trim().length < 3) found.subject = "Subject must be at least 3 characters";
    if (form.message.trim().length < 10) found.message = "Please write at least 10 characters";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    setFormError("");
    try {
      await createSupportRequest({
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success("Your message was sent to the administrators.");
      setForm({ category: "general", subject: "", message: "" });
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const requests = data?.requests || [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">Help &amp; Support</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Send a question or report a problem. Only the administrators can read what you write
          here. Your chats are never attached.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-4 sm:p-6">
        <FormAlert message={formError} />

        <SelectField
          id="category"
          name="category"
          label="What is this about?"
          value={form.category}
          onChange={handleChange}
          error={errors.category}
          disabled={sending}
        >
          {CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </SelectField>

        <FormField
          id="subject"
          name="subject"
          label="Subject"
          maxLength={120}
          value={form.subject}
          onChange={handleChange}
          error={errors.subject}
          disabled={sending}
        />

        <div>
          <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-ink">
            Message
          </label>
          <textarea
            id="message"
            name="message"
            rows={5}
            maxLength={2000}
            value={form.message}
            onChange={handleChange}
            disabled={sending}
            aria-invalid={Boolean(errors.message)}
            placeholder="Tell us what happened. Please do not include passwords."
            className={`w-full resize-y rounded-xl border bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:ring-2 focus:ring-brand/40 disabled:opacity-60 ${
              errors.message ? "border-rose-500" : "border-line focus:border-brand"
            }`}
          />
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-rose-500">{errors.message}</span>
            <span className="text-ink-soft">{form.message.length} / 2000</span>
          </div>
        </div>

        <button type="submit" disabled={sending} className="btn btn-primary">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {sending ? "Sending..." : "Send message"}
        </button>
      </form>

      <section>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ink-soft">Your messages</h3>
        <FormAlert message={error} />
        {loading && !data ? (
          <div className="card h-24 animate-pulse bg-surface-2" aria-busy="true" />
        ) : requests.length === 0 && !error ? (
          <EmptyState icon={LifeBuoy} title="No messages yet" description="Messages you send appear here with the answers." />
        ) : (
          <ul className="space-y-3">
            {requests.map((request) => (
              <li key={request.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                  <span className="badge">{STATUS_LABELS[request.status]}</span>
                  <span>{formatRelative(request.createdAt)}</span>
                </div>
                <p className="mt-2 break-words font-medium text-ink">{request.subject}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink-soft">{request.message}</p>
                {request.reply && (
                  <div className="mt-3 rounded-xl bg-surface-2 p-3 text-sm">
                    <p className="text-xs font-semibold text-brand">Reply from the team</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-ink">{request.reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}