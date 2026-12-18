import { useState } from "react";
import { Flag, Loader2, Save } from "lucide-react";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import useFetch from "../../hooks/useFetch.js";
import useToast from "../../hooks/useToast.js";
import { listReports, updateReport } from "../../services/adminService.js";
import { formatRelative } from "../../utils/dates.js";
import { getErrorMessage } from "../../utils/errors.js";

const selectClass =
  "rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/40";

const CATEGORY_LABELS = {
  general: "General",
  bug: "Bug",
  account: "Account",
  platform: "Platform",
  abuse_report: "Abuse report",
};

function ReportCard({ report, onSaved }) {
  const toast = useToast();
  const [status, setStatus] = useState(report.status);
  const [note, setNote] = useState(report.adminNote);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await updateReport(report.id, { status, adminNote: note });
      toast.success("Saved.");
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        <span className={`badge ${report.category === "abuse_report" ? "text-rose-500" : ""}`}>
          {CATEGORY_LABELS[report.category] || report.category}
        </span>
        <span>{formatRelative(report.createdAt)}</span>
        <span className="break-all">
          from {report.user ? `${report.user.name} (${report.user.email})` : "a deleted user"}
        </span>
      </div>

      <h3 className="mt-2 break-words font-semibold text-ink">{report.subject}</h3>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">{report.message}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr]">
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Status" className={selectClass}>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="Reply shown to the person on their Help page (optional)"
          aria-label="Reply to the person"
          className="w-full resize-y rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/40"
        />
      </div>

      <button type="button" onClick={save} disabled={saving} className="btn btn-primary mt-3">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save
      </button>
    </li>
  );
}

export default function AdminReports() {
  const [status, setStatus] = useState("active");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useFetch(
    () => listReports({ status, category, page, limit: 10 }),
    [status, category, page]
  );

  const reports = data?.reports || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <p className="text-sm text-ink-soft">
        These are messages that people chose to send to the administrators. Replies appear on the
        person&apos;s Help &amp; Support page.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status" className={selectClass}>
          <option value="active">Open and in progress</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
          <option value="all">All</option>
        </select>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Filter by category" className={selectClass}>
          <option value="all">All categories</option>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <FormAlert message={error} />

      {loading && !data ? (
        <div className="card h-40 animate-pulse bg-surface-2" aria-busy="true" />
      ) : reports.length === 0 && !error ? (
        <EmptyState icon={Flag} title="Nothing here" description="No reports match these filters." />
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <ReportCard key={`${report.id}-${report.status}-${report.adminNote}`} report={report} onSaved={reload} />
          ))}
        </ul>
      )}

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} disabled={loading} />
    </div>
  );
}