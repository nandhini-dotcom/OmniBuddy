import { Camera, Mail, MessageCircle, RefreshCw, Send } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import useFetch from "../../hooks/useFetch.js";
import { getPlatformStatus } from "../../services/adminService.js";

const icons = { telegram: Send, whatsapp: MessageCircle, instagram: Camera };

const Pill = ({ ok, children }) => (
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
      ok ? "bg-emerald-500/10 text-emerald-500" : "bg-surface-2 text-ink-soft"
    }`}
  >
    {children}
  </span>
);

export default function AdminPlatforms() {
  const { data, loading, error, reload } = useFetch(() => getPlatformStatus(), []);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Tokens and secrets are never shown here.</p>
        <button type="button" onClick={reload} disabled={loading} className="btn btn-outline">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <FormAlert message={error} />

      {!data ? (
        <div className="card h-40 animate-pulse bg-surface-2" aria-busy="true" />
      ) : (
        <>
          {data.platforms.map((platform) => {
            const Icon = icons[platform.id] || Send;
            return (
              <section key={platform.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-semibold text-ink">{platform.name}</h3>
                  </div>
                  <Pill ok={platform.running}>{platform.running ? "Running" : "Not running"}</Pill>
                </div>

                {platform.note && <p className="mt-3 text-sm text-ink-soft">{platform.note}</p>}

                {platform.id === "telegram" && (
                  <div className="mt-4 space-y-3 text-sm">
                    {!platform.configured && (
                      <p className="text-ink-soft">No bot token is set in server/.env, so the bot is off.</p>
                    )}
                    {platform.problem && <p className="text-amber-500">{platform.problem}</p>}
                    {platform.running && (
                      <p className="text-ink-soft">
                        Bot <span className="font-medium text-ink">@{platform.botUsername}</span> in{" "}
                        <span className="font-medium text-ink">{platform.mode}</span> mode.
                      </p>
                    )}
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        ["Linked accounts", platform.linkedAccounts],
                        ["Handled (24h)", platform.updates24h.processed],
                        ["Failed (24h)", platform.updates24h.failed],
                        ["Pending (24h)", platform.updates24h.received],
                      ].map(([name, value]) => (
                        <div key={name} className="rounded-xl bg-surface-2 px-3 py-2">
                          <dt className="text-xs text-ink-soft">{name}</dt>
                          <dd className="text-lg font-semibold text-ink">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </section>
            );
          })}

          <section className="card flex items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-ink">Email</h3>
                <p className="text-sm text-ink-soft">
                  {data.email.mode === "smtp"
                    ? "Password reset emails are sent through your email provider."
                    : "Development mode: reset links are printed in the server terminal."}
                </p>
              </div>
            </div>
            <Pill ok={data.email.mode === "smtp"}>{data.email.mode === "smtp" ? "Sending" : "Development"}</Pill>
          </section>
        </>
      )}
    </div>
  );
}