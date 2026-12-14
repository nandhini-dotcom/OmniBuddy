import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, Check, X } from "lucide-react";
import useToast from "../../hooks/useToast.js";
import {
  acknowledgeReminders,
  listDueReminders,
  updateReminder,
} from "../../services/reminderService.js";
import { getErrorMessage } from "../../utils/errors.js";
import { formatReminderTime } from "../../utils/reminderTime.js";

const POLL_MS = 30000;
const MAX_VISIBLE = 3;

export default function ReminderAlerts() {
  const toast = useToast();
  const [alerts, setAlerts] = useState([]);
  const shownRef = useRef(new Set()); // ids already shown during this visit

  const check = useCallback(async () => {
    try {
      const data = await listDueReminders();
      const fresh = data.reminders.filter((reminder) => !shownRef.current.has(reminder.id));
      if (fresh.length === 0) return;

      fresh.forEach((reminder) => shownRef.current.add(reminder.id));
      setAlerts((current) => [...current, ...fresh]);
    } catch {
      // A failed check should never disturb the person. It simply tries again later.
    }
  }, []);

  useEffect(() => {
    check();
    const timer = setInterval(check, POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  const dismiss = (id) => {
    setAlerts((current) => current.filter((alert) => alert.id !== id));
    acknowledgeReminders([id]).catch(() => {
      // If this fails, the alert simply shows again on the next visit.
    });
  };

  const markDone = async (id) => {
    try {
      await updateReminder(id, { status: "done" });
      setAlerts((current) => current.filter((alert) => alert.id !== id));
      toast.success("Reminder marked as done.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (alerts.length === 0) return null;

  const visible = alerts.slice(0, MAX_VISIBLE);
  const hiddenCount = alerts.length - visible.length;

  return (
    <div
      aria-live="assertive"
      className="fixed bottom-4 right-4 z-90 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
    >
      {visible.map((alert) => (
        <div
          key={alert.id}
          role="alert"
          className="animate-fade-up rounded-2xl border border-line bg-surface p-4 shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
              <BellRing className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Reminder</p>
              <p className="mt-0.5 break-words font-semibold text-ink">{alert.title}</p>
              {alert.notes && (
                <p className="mt-1 break-words text-sm text-ink-soft">{alert.notes}</p>
              )}
              <p className="mt-1 text-xs text-ink-soft">
                {formatReminderTime(alert.remindAt, alert.timezone)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => markDone(alert.id)} className="btn btn-primary flex-1">
              <Check className="h-4 w-4" />
              Mark done
            </button>
            <button type="button" onClick={() => dismiss(alert.id)} className="btn btn-outline flex-1">
              <X className="h-4 w-4" />
              Dismiss
            </button>
          </div>
        </div>
      ))}

      {hiddenCount > 0 && (
        <Link
          to="/dashboard/reminders"
          className="rounded-xl border border-line bg-surface px-4 py-2 text-center text-sm font-medium text-brand shadow-lg"
        >
          +{hiddenCount} more reminder{hiddenCount > 1 ? "s" : ""} due
        </Link>
      )}
    </div>
  );
}