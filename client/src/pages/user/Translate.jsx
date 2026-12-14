import AiProviderSelect from "../../components/common/AiProviderSelect.jsx";
import { useEffect, useState } from "react";
import { ArrowLeftRight, Copy, Info, Languages, Loader2 } from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import { getHealth } from "../../services/healthService.js";
import { translateText } from "../../services/translateService.js";
import { copyText } from "../../utils/clipboard.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";
import { LANGUAGES } from "../../utils/languages.js";

const MAX_LENGTH = 2000;

const QUICK_PAIRS = [
  { label: "Tamil → English", source: "ta", target: "en" },
  { label: "English → Tamil", source: "en", target: "ta" },
];

export default function Translate() {
  const { user } = useAuth();
  const toast = useToast();

  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [targetLanguage, setTargetLanguage] = useState(
    user.preferredLanguage && user.preferredLanguage !== "en" ? user.preferredLanguage : "ta"
  );
  const [text, setText] = useState("");
  const [translation, setTranslation] = useState("");
  const [simulated, setSimulated] = useState(false);
  const [aiMode, setAiMode] = useState("");

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  // Is the AI real or simulated?
  useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((data) => {
        if (!cancelled) setAiMode(data?.ai?.mode || "");
      })
      .catch(() => {
        // The banner is optional. Ignore errors.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const clearResult = () => {
    setTranslation("");
    setSimulated(false);
  };

  const applyPair = (pair) => {
    setSourceLanguage(pair.source);
    setTargetLanguage(pair.target);
    setErrors({});
    clearResult();
  };

  const swapLanguages = () => {
    if (sourceLanguage === "auto") return;
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
    if (translation && !simulated) setText(translation); // the result becomes the new input
    clearResult();
    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    const clean = text.trim();
    if (!clean) found.text = "Enter some text to translate";
    else if (clean.length > MAX_LENGTH) found.text = "Text must be 2,000 characters or fewer";
    if (sourceLanguage !== "auto" && sourceLanguage === targetLanguage) {
      found.targetLanguage = "Choose two different languages";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    setFormError("");
    clearResult();

    try {
      const data = await translateText({ text: clean, sourceLanguage, targetLanguage });
      setTranslation(data.translation);
      setSimulated(Boolean(data.simulated));
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    const copied = await copyText(translation);
    if (copied) toast.success("Copied to clipboard.");
    else toast.error("Could not copy. Select the text and copy it manually.");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">Translate</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Translate between Tamil, English and other languages. Your text is not saved.
        </p>
      </div>

      {aiMode === "mock" && (
        <div className="card flex items-start gap-3 p-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
            <span className="font-semibold text-ink">Development mode.</span> No AI provider is
            connected, so translations are not real. Set <code className="rounded bg-surface-2 px-1">AI_PROVIDER</code>{" "}
            in <code className="rounded bg-surface-2 px-1">server/.env</code> to translate for real.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-4 sm:p-6">
        <FormAlert message={formError} />
                <AiProviderSelect />

        <div className="flex flex-wrap gap-2">
          {QUICK_PAIRS.map((pair) => (
            <button
              key={pair.label}
              type="button"
              onClick={() => applyPair(pair)}
              disabled={loading}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-2 disabled:opacity-60"
            >
              {pair.label}
            </button>
          ))}
        </div>

        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <SelectField
            id="sourceLanguage"
            label="From"
            icon={Languages}
            value={sourceLanguage}
            onChange={(event) => {
              setSourceLanguage(event.target.value);
              setErrors({});
            }}
            disabled={loading}
          >
            <option value="auto">Detect language</option>
            {LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </SelectField>

          <button
            type="button"
            onClick={swapLanguages}
            disabled={loading || sourceLanguage === "auto"}
            aria-label="Swap languages"
            title={sourceLanguage === "auto" ? "Choose a source language to swap" : "Swap languages"}
            className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-surface-2 hover:text-ink disabled:opacity-50"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <SelectField
            id="targetLanguage"
            label="To"
            icon={Languages}
            value={targetLanguage}
            onChange={(event) => {
              setTargetLanguage(event.target.value);
              setErrors({});
            }}
            error={errors.targetLanguage}
            disabled={loading}
          >
            {LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </SelectField>
        </div>

        <div>
          <label htmlFor="text" className="mb-1.5 block text-sm font-medium text-ink">
            Text to translate
          </label>
          <textarea
            id="text"
            rows={6}
            maxLength={MAX_LENGTH}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setErrors((current) => ({ ...current, text: "" }));
              setFormError("");
            }}
            disabled={loading}
            placeholder="Type or paste text here"
            aria-invalid={Boolean(errors.text)}
            className={`w-full resize-y rounded-xl border bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:ring-2 focus:ring-brand/40 disabled:opacity-60 ${
              errors.text ? "border-rose-500" : "border-line focus:border-brand"
            }`}
          />
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-rose-500">{errors.text}</span>
            <span className="text-ink-soft">
              {text.length} / {MAX_LENGTH}
            </span>
          </div>
        </div>

        <button type="submit" disabled={loading || !text.trim()} className="btn btn-primary btn-lg w-full sm:w-auto">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
          {loading ? "Translating..." : "Translate"}
        </button>
      </form>

      {(loading || translation) && (
        <section className="card p-4 sm:p-6" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-ink">Translation</h3>
            {translation && (
              <button type="button" onClick={handleCopy} className="btn btn-outline">
                <Copy className="h-4 w-4" />
                Copy
              </button>
            )}
          </div>

          {loading ? (
            <div className="mt-4 space-y-2" aria-busy="true">
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
            </div>
          ) : (
            <>
              {simulated && (
                <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-500">
                  Simulated result. This is not a real translation.
                </p>
              )}
              <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed text-ink">
                {translation}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}