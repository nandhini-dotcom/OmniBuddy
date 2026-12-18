import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import useAuth from "../../hooks/useAuth.js";
import useFetch from "../../hooks/useFetch.js";
import { getAdminLogs } from "../../services/adminService.js";
import { formatRelative } from "../../utils/dates.js";
import { getInitials } from "../../utils/user.js";

export default function AdminProfile() {
  const { user } = useAuth();
  const { data, error } = useFetch(() => getAdminLogs({ limit: 20, mine: 1 }), []);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="card flex items-center gap-4 p-5">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-linear-to-br from-indigo-500 to-fuchsia-500 text-xl font-bold text-white">
          {getInitials(user.name)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold text-ink">{user.name}</h2>
          <p className="truncate text-sm text-ink-soft">{user.email}</p>
          <span className="badge mt-2">Administrator</span>
        </div>
      </section>

      <div className="card flex items-start gap-3 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
          Change your password in{" "}
          <Link to="/dashboard/settings" className="font-medium text-brand hover:underline">
            Settings
          </Link>
          . The administrator role itself can only be given or removed from the server with{" "}
          <code className="rounded bg-surface-2 px-1">node scripts/createAdmin.js</code>.
        </p>
      </div>

      <section className="card p-5">
        <h3 className="font-semibold text-ink">Your recent admin actions</h3>
        <FormAlert message={error} />
        {!data ? null : data.logs.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">You have not done anything yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {data.logs.map((log) => (
              <li key={log.id} className="flex flex-col gap-0.5 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0 break-words text-ink">{log.details || log.action}</span>
                <span className="shrink-0 text-xs text-ink-soft">
                  {formatRelative(log.createdAt)}
                  {log.ip ? ` • ${log.ip}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}