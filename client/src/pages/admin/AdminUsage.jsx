import { RefreshCw } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import useFetch from "../../hooks/useFetch.js";
import { getUsage } from "../../services/adminService.js";

function BarChart({ rows, valueKey, label, color = "bg-brand" }) {
  const max = Math.max(1, ...rows.map((row) => row[valueKey]));

  return (
    <div>
      <p className="text-sm font-medium text-ink">{label}</p>
      <div className="mt-3 flex h-36 items-end gap-1 sm:gap-1.5" role="img" aria-label={label}>
        {rows.map((row) => (
          <div key={row.date} className="group flex h-full flex-1 flex-col justify-end" title={`${row.date}: ${row[valueKey]}`}>
            <div
              className={`w-full rounded-t ${color} transition-opacity group-hover:opacity-80`}
              style={{ height: `${Math.max(2, (row[valueKey] / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-ink-soft">
        <span>{rows[0]?.date.slice(5)}</span>
        <span>{rows[rows.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}

function CountList({ title, rows, emptyText }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0) || 1;

  return (
    <section className="card p-5">
      <h3 className="font-semibold text-ink">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{emptyText}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex justify-between text-sm">
                <span className="text-ink">{row.label}</span>
                <span className="text-ink-soft">{row.count}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(row.count / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminUsage() {
  const { data, loading, error, reload } = useFetch(() => getUsage(), []);
  const usage = data?.usage;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Statistics only. Days are shown in UTC.</p>
        <button type="button" onClick={reload} disabled={loading} className="btn btn-outline">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <FormAlert message={error} />

      {!usage ? (
        <div className="card h-64 animate-pulse bg-surface-2" aria-busy="true" />
      ) : (
        <>
          <section className="card grid gap-6 p-5 lg:grid-cols-2">
            <BarChart rows={usage.messagesPerDay} valueKey="userMessages" label="Messages sent by people (14 days)" />
            <BarChart rows={usage.messagesPerDay} valueKey="aiReplies" label="AI replies (14 days)" color="bg-fuchsia-500" />
            <BarChart rows={usage.newUsersPerDay} valueKey="count" label="New users (14 days)" color="bg-emerald-500" />
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <CountList
              title="AI replies by provider (30 days)"
              emptyText="No replies yet."
              rows={usage.repliesByProvider.map((row) => ({ label: row.label, count: row.count }))}
            />
            <CountList
              title="Conversations by platform"
              emptyText="No conversations yet."
              rows={usage.conversationsByPlatform.map((row) => ({ label: row.platform, count: row.count }))}
            />
            <CountList
              title="Messages by platform (30 days)"
              emptyText="No messages yet."
              rows={usage.messagesByPlatform30d.map((row) => ({ label: row.platform, count: row.count }))}
            />
          </div>

          <section className="card p-5">
            <h3 className="font-semibold text-ink">Stored content (counts)</h3>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
              {[
                ["Documents", usage.content.documents],
                ["Reminders (upcoming)", usage.content.remindersPending],
                ["Reminders (done)", usage.content.remindersDone],
                ["Memories", usage.content.memories],
                ["Support requests", usage.content.supportRequests],
              ].map(([name, value]) => (
                <div key={name} className="rounded-xl bg-surface-2 px-3 py-2">
                  <dt className="text-xs text-ink-soft">{name}</dt>
                  <dd className="text-lg font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
  );
}