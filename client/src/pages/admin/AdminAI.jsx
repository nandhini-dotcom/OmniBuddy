import { useState } from "react";
import { CheckCircle2, Cpu, Eye, Info, Loader2, XCircle } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import useFetch from "../../hooks/useFetch.js";
import { getAiConfig, testAiProvider } from "../../services/adminService.js";
import { getErrorMessage } from "../../utils/errors.js";

function ProviderCard({ provider, onTested }) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null);

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult(await testAiProvider(provider.id));
      onTested();
    } catch (error) {
      setResult({ ok: false, message: getErrorMessage(error), detail: "" });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <Cpu className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-semibold text-ink">
              #{provider.order} {provider.label}
            </h3>
            <p className="text-xs text-ink-soft">
              {provider.type} • {provider.host || "local"}
            </p>
          </div>
        </div>
        <button type="button" onClick={runTest} disabled={testing} className="btn btn-outline">
          {testing && <Loader2 className="h-4 w-4 animate-spin" />}
          Test now
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div className="rounded-xl bg-surface-2 px-3 py-2">
          <dt className="text-xs text-ink-soft">Model</dt>
          <dd className="break-all font-medium text-ink">{provider.model}</dd>
        </div>
        <div className="rounded-xl bg-surface-2 px-3 py-2">
          <dt className="text-xs text-ink-soft">API key</dt>
          <dd className="font-medium text-ink">{provider.hasKey ? "Set" : "Not needed"}</dd>
        </div>
        <div className="rounded-xl bg-surface-2 px-3 py-2">
          <dt className="text-xs text-ink-soft">Reads images</dt>
          <dd className="flex items-center gap-1 font-medium text-ink">
            <Eye className="h-3.5 w-3.5" />
            {provider.vision ? "Yes" : "No"}
          </dd>
        </div>
        <div className="rounded-xl bg-surface-2 px-3 py-2">
          <dt className="text-xs text-ink-soft">Status</dt>
          <dd className={`font-medium ${provider.coolingDownUntil ? "text-amber-500" : "text-emerald-500"}`}>
            {provider.coolingDownUntil ? "Paused after a failure" : "Ready"}
          </dd>
        </div>
      </dl>

      {result && (
        <div
          role="status"
          className={`mt-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${
            result.ok ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
          }`}
        >
          {result.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <div className="min-w-0 break-words">
            {result.ok ? (
              <p>Works. Answered in {result.latencyMs} ms.</p>
            ) : (
              <>
                <p>{result.message}</p>
                {result.detail && <p className="mt-1 text-xs opacity-80">{result.detail}</p>}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default function AdminAI() {
  const { data, error, reload } = useFetch(() => getAiConfig(), []);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <FormAlert message={error} />

      <div className="card flex items-start gap-3 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
          This page is read-only. API keys are never shown. To add, remove or reorder providers,
          edit <code className="rounded bg-surface-2 px-1">AI_PROVIDERS</code> in{" "}
          <code className="rounded bg-surface-2 px-1">server/.env</code> and restart the server.
          In Auto mode the providers are tried in the order shown.
        </p>
      </div>

      {!data ? (
        <div className="card h-40 animate-pulse bg-surface-2" aria-busy="true" />
      ) : (
        <>
          {data.mode === "mock" && (
            <p className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-500">
              Development mode: no real AI is connected. Replies are simulated.
            </p>
          )}

          {data.providers.map((provider) => (
            <ProviderCard key={provider.id} provider={provider} onTested={reload} />
          ))}

          <section className="card p-5">
            <h3 className="font-semibold text-ink">Limits</h3>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-surface-2 px-3 py-2">
                <dt className="text-xs text-ink-soft">Messages of context</dt>
                <dd className="text-lg font-semibold text-ink">{data.settings.maxContextMessages}</dd>
              </div>
              <div className="rounded-xl bg-surface-2 px-3 py-2">
                <dt className="text-xs text-ink-soft">Max answer tokens</dt>
                <dd className="text-lg font-semibold text-ink">{data.settings.maxOutputTokens}</dd>
              </div>
              <div className="rounded-xl bg-surface-2 px-3 py-2">
                <dt className="text-xs text-ink-soft">Time limit (s)</dt>
                <dd className="text-lg font-semibold text-ink">{data.settings.timeoutSeconds}</dd>
              </div>
            </dl>
          </section>
        </>
      )}
    </div>
  );
}