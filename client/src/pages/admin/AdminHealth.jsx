import { RefreshCw } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import useFetch from "../../hooks/useFetch.js";
import { getSystemHealth } from "../../services/adminService.js";

const formatUptime = (seconds) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m ${seconds % 60}s`;
};

function Metric({ label, value, good }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2.5">
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className={`break-words text-base font-semibold ${good === false ? "text-rose-500" : "text-ink"}`}>{value}</dd>
    </div>
  );
}

export default function AdminHealth() {
  const { data, loading, error, reload } = useFetch(() => getSystemHealth(), []);
  const health = data?.health;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          {health ? `Checked ${new Date(health.checkedAt).toLocaleTimeString()}` : "Checking..."}
        </p>
        <button type="button" onClick={reload} disabled={loading} className="btn btn-outline">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <FormAlert message={error} />

      {!health ? (
        <div className="card h-40 animate-pulse bg-surface-2" aria-busy="true" />
      ) : (
        <>
          <section className="card p-5">
            <h3 className="font-semibold text-ink">Server</h3>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric label="Status" value={health.server.status} />
              <Metric label="Environment" value={health.server.environment} />
              <Metric label="Running for" value={formatUptime(health.server.uptimeSeconds)} />
              <Metric label="Node.js" value={health.server.nodeVersion} />
              <Metric label="System" value={health.server.system} />
              <Metric label="Started" value={new Date(health.server.startedAt).toLocaleString()} />
            </dl>
          </section>

          <section className="card p-5">
            <h3 className="font-semibold text-ink">Database</h3>
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <Metric label="Connection" value={health.database.status} good={health.database.status === "connected"} />
              <Metric label="Response time" value={health.database.pingMs === null ? "n/a" : `${health.database.pingMs} ms`} />
            </dl>
          </section>

          <section className="card p-5">
            <h3 className="font-semibold text-ink">Memory</h3>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric label="This server (total)" value={`${health.memory.processMb} MB`} />
              <Metric label="Heap used" value={`${health.memory.heapUsedMb} of ${health.memory.heapTotalMb} MB`} />
              <Metric label="Computer free" value={`${health.memory.systemFreeMb} of ${health.memory.systemTotalMb} MB`} />
            </dl>
          </section>
        </>
      )}
    </div>
  );
}