import { useEffect, useMemo, useState } from "react";
import {
  BellRing,
  CalendarClock,
  Check,
  Info,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import FormField from "../../components/common/FormField.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import {
  createReminder,
  deleteReminder,
  listReminders,
  updateReminder,
} from "../../services/reminderService.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";
import {
  dateToZonedInput,
  formatReminderTime,
  zonedInputToDate,
} from "../../utils/reminderTime.js";
import { detectTimezone, getTimezones } from "../../utils/timezones.js";

const PAGE_SIZE = 10;

const iconButton =
  "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition hover:bg-surface-2 hover:text-ink disabled:opacity-60";

const buildNewForm = (timezone) => ({
  title: "",
  notes: "",
  when: dateToZonedInput(new Date(Date.now() + 60 * 60 * 1000), timezone), // one hour from now
  timezone,
});

export default function Reminders() {
  const { user } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState("pending");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [reminders, setReminders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [counts, setCounts] = useState({ pending: 0, done: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // the reminder being edited, or null for a new one
  const [form, setForm] = useState(() => buildNewForm(user.timezone || detectTimezone()));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const zones = useMemo(() => {
    const list = getTimezones();
    return list.includes(form.timezone) ? list : [form.timezone, ...list];
  }, [form.timezone]);

  // Load the current tab and page
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    listReminders({ status: tab, page, limit: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setReminders(data.reminders);
        setPagination(data.pagination);
        setCounts(data.counts);
        // If the last item on a page was removed, go back one page
        if (data.reminders.length === 0 && page > 1) setPage((current) => Math.max(1, current - 1));
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab, page, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const switchTab = (next) => {
    if (next === tab) return;
    setTab(next);
    setPage(1);
  };

  const openNew = () => {
    setEditing(null);
    setForm(buildNewForm(user.timezone || detectTimezone()));
    setErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (reminder) => {
    setEditing(reminder);
    setForm({
      title: reminder.title,
      notes: reminder.notes,
      when: dateToZonedInput(reminder.remindAt, reminder.timezone),
      timezone: reminder.timezone,
    });
    setErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (!saving) setFormOpen(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "", ...(name === "when" ? { remindAt: "" } : {}) }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const title = form.title.trim();
    const when = zonedInputToDate(form.when, form.timezone);
    const timeChanged =
      !editing || !when || when.toISOString() !== new Date(editing.remindAt).toISOString();

    const found = {};
    if (!title) found.title = "Title is required";
    else if (title.length > 120) found.title = "Title must be 120 characters or fewer";
    if (form.notes.length > 1000) found.notes = "Notes must be 1,000 characters or fewer";

    if (!form.when) found.remindAt = "Choose a date and time";
    else if (!when) found.remindAt = "Enter a valid date and time";
    else if (timeChanged && when.getTime() <= Date.now()) found.remindAt = "Choose a time in the future";

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      title,
      notes: form.notes.trim(),
      timezone: form.timezone,
      // When editing, the time is only sent if it changed (an overdue reminder can still be renamed)
      ...(timeChanged ? { remindAt: when.toISOString() } : {}),
    };

    setSaving(true);
    setFormError("");

    try {
      if (editing) {
        await updateReminder(editing.id, payload);
        toast.success("Reminder updated.");
      } else {
        await createReminder(payload);
        toast.success("Reminder created.");
        setTab("pending");
        setPage(1);
      }
      setFormOpen(false);
      reload();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleDone = async (reminder) => {
    setBusyId(reminder.id);
    try {
      await updateReminder(reminder.id, { status: reminder.status === "done" ? "pending" : "done" });
      toast.success(reminder.status === "done" ? "Moved back to upcoming." : "Marked as done.");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteReminder(deleteTarget.id);
      toast.success("Reminder deleted.");
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const tabClass = (name) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition ${
      tab === name ? "bg-brand/10 text-brand" : "text-ink-soft hover:bg-surface-2 hover:text-ink"
    }`;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">Reminders</h2>
          <p className="mt-1 text-sm text-ink-soft">Times are saved with the timezone you choose.</p>
        </div>
        <button type="button" onClick={openNew} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          New reminder
        </button>
      </div>

      <div className="card flex items-start gap-3 p-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
          Reminders show as an alert while OmniBuddy is open in a browser tab. Delivery through
          Telegram, WhatsApp and Instagram is planned for later phases.
        </p>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-4 sm:p-6">
          <h3 className="font-semibold text-ink">{editing ? "Edit reminder" : "New reminder"}</h3>

          <FormAlert message={formError} />

          <FormField
            id="title"
            name="title"
            label="Title"
            icon={BellRing}
            placeholder="For example: Call the bank"
            maxLength={120}
            value={form.title}
            onChange={handleChange}
            error={errors.title}
            disabled={saving}
          />

          <div>
            <label htmlFor="notes" className="mb-1.5 block text-sm font-medium text-ink">
              Notes (optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              maxLength={1000}
              value={form.notes}
              onChange={handleChange}
              disabled={saving}
              className={`w-full resize-y rounded-xl border bg-surface px-4 py-2.5 text-sm text-ink outline-none transition focus:ring-2 focus:ring-brand/40 disabled:opacity-60 ${
                errors.notes ? "border-rose-500" : "border-line focus:border-brand"
              }`}
            />
            {errors.notes && <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.notes}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="when"
              name="when"
              type="datetime-local"
              label="Date and time"
              icon={CalendarClock}
              value={form.when}
              onChange={handleChange}
              error={errors.remindAt}
              disabled={saving}
            />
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
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeForm} disabled={saving} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving..." : editing ? "Save changes" : "Create reminder"}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-1" role="tablist" aria-label="Reminder filter">
        <button type="button" role="tab" aria-selected={tab === "pending"} onClick={() => switchTab("pending")} className={tabClass("pending")}>
          Upcoming ({counts.pending})
        </button>
        <button type="button" role="tab" aria-selected={tab === "done"} onClick={() => switchTab("done")} className={tabClass("done")}>
          Completed ({counts.done})
        </button>
      </div>

      <FormAlert message={error} />

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card h-[84px] animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : reminders.length === 0 && !error ? (
        <EmptyState
          icon={BellRing}
          title={tab === "pending" ? "No upcoming reminders" : "No completed reminders"}
          description={
            tab === "pending"
              ? "Create a reminder and it will alert you at the time you choose."
              : "Reminders you mark as done will appear here."
          }
          action={
            tab === "pending" && (
              <button type="button" onClick={openNew} className="btn btn-primary">
                <Plus className="h-4 w-4" />
                New reminder
              </button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {reminders.map((reminder) => {
            const overdue =
              reminder.status === "pending" && new Date(reminder.remindAt).getTime() < Date.now();
            const busy = busyId === reminder.id;

            return (
              <li key={reminder.id} className="card flex items-start gap-3 p-4">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <BellRing className="h-5 w-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className={`break-words font-medium ${
                      reminder.status === "done" ? "text-ink-soft line-through" : "text-ink"
                    }`}
                  >
                    {reminder.title}
                  </p>
                  {reminder.notes && (
                    <p className="mt-0.5 line-clamp-2 break-words text-sm text-ink-soft">{reminder.notes}</p>
                  )}
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                    <span>{formatReminderTime(reminder.remindAt, reminder.timezone)}</span>
                    <span>• {reminder.timezone}</span>
                    {overdue && (
                      <span className="rounded-full bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-500">
                        Overdue
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => toggleDone(reminder)}
                    disabled={busy}
                    aria-label={reminder.status === "done" ? "Move back to upcoming" : "Mark as done"}
                    title={reminder.status === "done" ? "Move back to upcoming" : "Mark as done"}
                    className={iconButton}
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : reminder.status === "done" ? (
                      <RotateCcw className="h-4 w-4" />
                    ) : (
                      <Check className="h-4 w-4 text-emerald-500" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(reminder)}
                    disabled={busy}
                    aria-label={`Edit ${reminder.title}`}
                    className={iconButton}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(reminder)}
                    disabled={busy}
                    aria-label={`Delete ${reminder.title}`}
                    className={`${iconButton} hover:text-rose-500`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onChange={setPage}
        disabled={loading}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Delete this reminder?"
        description={deleteTarget ? `"${deleteTarget.title}" will be permanently deleted.` : ""}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}