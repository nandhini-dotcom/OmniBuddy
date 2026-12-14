import { useEffect, useState } from "react";
import { Bot } from "lucide-react";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import { getAiProviders } from "../../services/aiService.js";
import { updateProfile } from "../../services/userService.js";
import { getErrorMessage } from "../../utils/errors.js";

// "Auto" tries your AIs in order. A specific choice uses only that AI.
export default function AiProviderSelect({ className = "" }) {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [info, setInfo] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAiProviders()
      .then((data) => {
        if (!cancelled) setInfo(data);
      })
      .catch(() => {
        // The dropdown is optional. If this fails, simply hide it.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Nothing to choose when fewer than two real AIs are configured
  if (!info || info.mode === "mock" || info.providers.length < 2) return null;

  const saved = user.aiProvider || "auto";
  const value = saved === "auto" || info.providers.some((item) => item.id === saved) ? saved : "auto";

  const handleChange = async (event) => {
    const next = event.target.value;
    setSaving(true);
    try {
      const data = await updateProfile({ aiProvider: next });
      updateUser(data.user);
      const label = info.providers.find((item) => item.id === next)?.label;
      toast.success(next === "auto" ? "AI set to Auto." : `AI set to ${label}.`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <label
      title="Auto tries the next AI if one is unavailable. A specific choice uses only that AI."
      className={`inline-flex items-center gap-2 text-xs font-medium text-ink-soft ${className}`}
    >
      <Bot className="h-4 w-4 text-brand" />
      <span className="sr-only sm:not-sr-only">AI</span>
      <select
        value={value}
        onChange={handleChange}
        disabled={saving}
        aria-label="Choose which AI answers"
        className="rounded-lg border border-line bg-surface px-2 py-1.5 text-xs text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
      >
        <option value="auto">Auto</option>
        {info.providers.map((provider) => (
          <option key={provider.id} value={provider.id}>
            {provider.label}
          </option>
        ))}
      </select>
    </label>
  );
}