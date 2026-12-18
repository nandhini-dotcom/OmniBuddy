import { useEffect, useState } from "react";
import FormAlert from "../../components/common/FormAlert.jsx";
import Switch from "../../components/common/Switch.jsx";
import useFetch from "../../hooks/useFetch.js";
import useToast from "../../hooks/useToast.js";
import { getFeatures, updateFeatures } from "../../services/adminService.js";
import { getErrorMessage } from "../../utils/errors.js";

export default function AdminFeatures() {
  const toast = useToast();
  const { data, error } = useFetch(() => getFeatures(), []);
  const [features, setFeatures] = useState(null);
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => {
    if (data) setFeatures(data.features);
  }, [data]);

  const toggle = async (feature, enabled) => {
    setSavingKey(feature.key);
    try {
      const result = await updateFeatures({ [feature.key]: enabled });
      setFeatures(result.features);
      toast.success(`${feature.label} turned ${enabled ? "on" : "off"}.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <p className="text-sm text-ink-soft">
        Turning a feature off blocks creating new things or asking the AI. People can still view
        and delete their own data. Changes apply within a few seconds.
      </p>

      <FormAlert message={error} />

      {!features ? (
        <div className="card h-40 animate-pulse bg-surface-2" aria-busy="true" />
      ) : (
        <ul className="space-y-3">
          {features.map((feature) => (
            <li key={feature.key} className="card flex items-center justify-between gap-4 p-4 sm:p-5">
              <div className="min-w-0">
                <p className="font-medium text-ink">{feature.label}</p>
                <p className="mt-0.5 text-sm text-ink-soft">{feature.description}</p>
              </div>
              <Switch
                id={`feature-${feature.key}`}
                label={feature.label}
                checked={feature.enabled}
                onChange={(next) => toggle(feature, next)}
                disabled={savingKey === feature.key}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}