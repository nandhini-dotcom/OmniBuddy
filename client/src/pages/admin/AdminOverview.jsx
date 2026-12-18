import { Link } from "react-router-dom";
import { Activity, Flag, MessageSquare, MessagesSquare, UserCheck, UserPlus, Users } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import StatCard from "../../components/admin/StatCard.jsx";
import useFetch from "../../hooks/useFetch.js";
import { getOverview } from "../../services/adminService.js";
import { formatRelative } from "../../utils/dates.js";

const chip = (ok) =>
  `rounded-full px-2.5 py-1 text-xs font-semibold ${
    ok ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
  }`;

export default function AdminOverview() {
  const { data, loading, error } = useFetch(() => getOverview(), []);

  if (loading && !data) {
    return (
      <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="card h-28 animate-pulse bg-surface-2" />
        ))}
      </div>
    );
  }

  if (!data) return <FormAlert message={error} />;

  const { stats, status, recentActions } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <FormAlert message={error} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Users} label="Total users" value={stats.users} />
        <StatCard icon={UserPlus} label="New users (7 days)" value={stats.newUsers7d} />
        <StatCard icon={UserCheck} label="Logged in (7 days)" value={stats.activeUsers7d} />
        <StatCard icon={MessageSquare} label="Conversations" value={stats.conversations} />
        <StatCard icon={MessagesSquare} label="Messages" value={stats.messages} />
        <Link to="/admin/reports" className="block transition hover:-translate-y-0.5">
          <StatCard icon={Flag} label="Open reports" value={stats.openReports} hint="Tap to review" />
        </Link>
      </div>

      <section className="card p-5">
        <h2 className="font-semibold text-ink">Quick status</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className={chip(status.database === "connected")}>Database: {status.database}</span>
          <span className={chip(status.aiMode === "live")}>
            AI: {status.aiMode === "live" ? `${status.aiProviders} connected` : "simulated"}
          </span>
          <span className={chip(status.telegram === "on")}>Telegram: {status.telegram}</span>
          <span className={chip(status.email === "smtp")}>
            Email: {status.email === "smtp" ? "sending" : "development"}
          </span>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Numbers are refreshed about once a minute. Admins see counts only, never private chats.
        </p>
      </section>

      <section className="card p-5">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-brand" />
          <h2 className="font-semibold text-ink">Recent admin activity</h2>
        </div>
        {recentActions.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">No admin actions yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {recentActions.map((action) => (
              <li key={action.id} className="flex flex-col gap-0.5 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0 break-words text-ink">
                  <span className="font-medium">{action.admin}</span>: {action.details || action.action}
                </span>
                <span className="shrink-0 text-xs text-ink-soft">{formatRelative(action.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}