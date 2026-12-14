import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brain, Info, Loader2, Plus, Trash2 } from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import SelectField from "../../components/common/SelectField.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import {
  createMemory,
  deleteAllMemories,
  deleteMemory,
  listMemories,
} from "../../services/memoryService.js";
import { formatRelative } from "../../utils/dates.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const MAX_LENGTH = 500;

const CATEGORIES = [
  { value: "preference", label: "Preference" },
  { value: "personal", label: "Personal" },
  { value: "work", label: "Work or study" },
  { value: "other", label: "Other" },
];

const categoryLabel = (value) => CATEGORIES.find((item) => item.value === value)?.label || value;

export default function Memories() {
  const { user } = useAuth();
  const toast = useToast();

  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [content, setContent] = useState("");
  const [category, setCategory] = useState("preference");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] = useState(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const enabled = user.memoryEnabled;

  useEffect(() => {
    let cancelled = false;

    listMemories()
      .then((data) => {
        if (!cancelled) setMemories(data.memories);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const clean = content.trim();
    const found = {};
    if (clean.length < 2) found.content = "Memory must be at least 2 characters";
    else if (clean.length > MAX_LENGTH) found.content = "Memory must be 500 characters or fewer";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setFormError("");

    try {
      const data = await createMemory({ content: clean, category });
      setMemories((current) => [data.memory, ...current]);
      setContent("");
      toast.success("Memory saved.");
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await deleteMemory(id);
      setMemories((current) => current.filter((memory) => memory.id !== id));
      toast.success("Memory deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await deleteAllMemories();
      setMemories([]);
      setClearOpen(false);
      toast.success("All memories deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">Saved memories</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Short notes you choose to save. OmniBuddy uses them to answer in the way you prefer.
        </p>
      </div>

      {!enabled && (
        <div className="card flex items-start gap-3 border-amber-500/40 p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-sm leading-relaxed text-ink-soft">
            <span className="font-semibold text-ink">Personal memory is turned off.</span> Your
            saved notes are not shared with the AI, and you cannot add new ones. Turn it on in{" "}
            <Link to="/dashboard/settings" className="font-medium text-brand hover:underline">
              Settings
            </Link>
            . You can still view and delete memories here.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-4 sm:p-6">
        <FormAlert message={formError} />

        <div>
          <label htmlFor="memory-content" className="mb-1.5 block text-sm font-medium text-ink">
            What should OmniBuddy remember?
          </label>
          <textarea
            id="memory-content"
            rows={3}
            maxLength={MAX_LENGTH}
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              setErrors((current) => ({ ...current, content: "" }));
              setFormError("");
            }}
            disabled={!enabled || saving}
            placeholder="For example: I prefer short answers. I am learning React."
            aria-invalid={Boolean(errors.content)}
            className={`w-full resize-y rounded-xl border bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:ring-2 focus:ring-brand/40 disabled:opacity-60 ${
              errors.content ? "border-rose-500" : "border-line focus:border-brand"
            }`}
          />
          <div className="mt-1.5 flex items-center justify-between gap-3 text-xs">
            <span className={errors.content ? "font-medium text-rose-500" : "text-ink-soft"}>
              {errors.content || "Do not save passwords, card numbers or ID numbers."}
            </span>
            <span className="shrink-0 text-ink-soft">
              {content.length} / {MAX_LENGTH}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56">
            <SelectField
              id="memory-category"
              label="Category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              error={errors.category}
              disabled={!enabled || saving}
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </SelectField>
          </div>
          <button type="submit" disabled={!enabled || saving || content.trim().length < 2} className="btn btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {saving ? "Saving..." : "Save memory"}
          </button>
        </div>
      </form>

      <FormAlert message={loadError} />

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card h-[72px] animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : memories.length === 0 && !loadError ? (
        <EmptyState
          icon={Brain}
          title="No saved memories"
          description="Add a short note above. Nothing is ever saved automatically."
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {memories.length} saved {memories.length === 1 ? "memory" : "memories"}
            </p>
            {memories.length > 0 && (
              <button
                type="button"
                onClick={() => setClearOpen(true)}
                className="text-sm font-medium text-rose-500 hover:underline"
              >
                Delete all
              </button>
            )}
          </div>

          <ul className="space-y-3">
            {memories.map((memory) => (
              <li key={memory.id} className="card flex items-start gap-3 p-4">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Brain className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
                    {memory.content}
                  </p>
                  <p className="mt-1.5 flex items-center gap-2 text-xs text-ink-soft">
                    <span className="badge">{categoryLabel(memory.category)}</span>
                    <span>{formatRelative(memory.createdAt)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(memory.id)}
                  disabled={busyId === memory.id}
                  aria-label="Delete memory"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-soft transition hover:bg-surface-2 hover:text-rose-500 disabled:opacity-60"
                >
                  {busyId === memory.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={clearOpen}
        danger
        title="Delete all memories?"
        description="Every saved memory will be permanently deleted. This cannot be undone."
        confirmLabel="Delete all"
        loading={clearing}
        onConfirm={handleClearAll}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}