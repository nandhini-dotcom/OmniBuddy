import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Info,
  Lightbulb,
  Loader2,
  MessageSquare,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import useToast from "../../hooks/useToast.js";
import {
  deleteDocument,
  listDocuments,
  startDocumentChat,
  uploadDocument,
} from "../../services/documentService.js";
import { getHealth } from "../../services/healthService.js";
import { formatRelative } from "../../utils/dates.js";
import { getErrorMessage } from "../../utils/errors.js";
import {
  DOCUMENT_EXTENSIONS,
  MAX_FILE_BYTES,
  formatBytes,
  getFileExtension,
} from "../../utils/files.js";

const ACTIONS = [
  { key: "summarize", label: "Summarize", icon: Sparkles },
  { key: "concepts", label: "Explain concepts", icon: Lightbulb },
  { key: "chat", label: "Ask questions", icon: MessageSquare },
];

const validateFile = (file, maxBytes) => {
  const extension = getFileExtension(file.name);
  if (!DOCUMENT_EXTENSIONS.includes(extension)) {
    return "Unsupported file type. Upload a PDF, Word (.docx), .txt or .md file.";
  }
  if (file.size === 0) return "The file is empty.";
  if (file.size > maxBytes) {
    return `The file is too large. The limit is ${formatBytes(maxBytes)}.`;
  }
  return "";
};

export default function Documents() {
  const toast = useToast();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [limits, setLimits] = useState({
    maxDocuments: 20,
    maxFileBytes: MAX_FILE_BYTES,
    promptChars: 60000,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [aiMode, setAiMode] = useState("");

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [dragging, setDragging] = useState(false);

  const [busy, setBusy] = useState(null); // { id, action } while a summary or chat is starting
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    listDocuments()
      .then((data) => {
        if (cancelled) return;
        setDocuments(data.documents);
        setLimits(data.limits);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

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

  const working = uploading || Boolean(busy);
  const full = documents.length >= limits.maxDocuments;

  const handleFile = async (file) => {
    if (!file || working) return;

    if (full) {
      setUploadError(`You can keep up to ${limits.maxDocuments} documents. Delete one first.`);
      return;
    }

    const problem = validateFile(file, limits.maxFileBytes);
    if (problem) {
      setUploadError(problem);
      return;
    }

    setUploading(true);
    setProgress(0);
    setUploadError("");

    try {
      const data = await uploadDocument(file, setProgress);
      setDocuments((current) => [data.document, ...current]);
      toast.success(`"${data.document.name}" is ready.`);
    } catch (error) {
      setUploadError(getErrorMessage(error));
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const startChat = async (document, action) => {
    if (working) return;
    setBusy({ id: document.id, action });

    try {
      const data = await startDocumentChat(document.id, action);
      if (data.aiError) {
        toast.info("The AI could not answer yet. You can try again inside the chat.");
      }
      navigate(`/dashboard/chat/${data.conversationId}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setBusy(null);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteDocument(deleteTarget.id);
      setDocuments((current) => current.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Document deleted.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">Document assistant</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Upload a document, then summarize it, have difficult ideas explained, or ask questions
          about it.
        </p>
      </div>

      {aiMode === "mock" && (
        <div className="card flex items-start gap-3 p-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
            <span className="font-semibold text-ink">Development mode.</span> No AI provider is
            connected, so answers about your document are simulated. Uploading and reading files
            works for real.
          </p>
        </div>
      )}

      {/* Upload area */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!working) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`card border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragging ? "border-brand bg-brand/5" : "border-line"
        }`}
      >
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand">
          {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
        </span>

        <p className="mt-4 font-semibold text-ink">
          {uploading
            ? progress < 100
              ? `Uploading... ${progress}%`
              : "Reading the document..."
            : "Drop a file here, or choose one"}
        </p>
        <p className="mt-1 text-sm text-ink-soft">
          PDF, Word (.docx), .txt or .md. Up to {formatBytes(limits.maxFileBytes)}. One file at a
          time.
        </p>

        {uploading && (
          <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          className="hidden"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={working || full}
          className="btn btn-primary mt-5"
        >
          <Upload className="h-4 w-4" />
          Choose a file
        </button>

        <p className="mt-3 text-xs text-ink-soft">
          {documents.length} of {limits.maxDocuments} documents used
        </p>
      </div>

      <FormAlert message={uploadError} />

      <div className="card flex items-start gap-3 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
          <span className="font-semibold text-ink">Your privacy.</span> The file itself is not
          saved. Only its text is kept in your private account, and you can delete it any time.
          When you ask about a document, its text is sent to the AI provider that answers. Scanned
          PDFs (pictures of pages) cannot be read yet.
        </p>
      </div>

      <FormAlert message={loadError} />

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1].map((item) => (
            <div key={item} className="card h-[120px] animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : documents.length === 0 && !loadError ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Upload your first document above to get started."
        />
      ) : (
        <ul className="space-y-3">
          {documents.map((document) => (
            <li key={document.id} className="card p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <FileText className="h-5 w-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{document.name}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                    <span className="badge">{document.extension.toUpperCase()}</span>
                    <span>{formatBytes(document.sizeBytes)}</span>
                    {document.pageCount ? <span>• {document.pageCount} pages</span> : null}
                    <span>• {document.charCount.toLocaleString()} characters</span>
                    <span>• {formatRelative(document.createdAt)}</span>
                  </p>
                  {document.cutForAi && (
                    <p className="mt-1 text-xs text-amber-500">
                      Long document: answers use the first {limits.promptChars.toLocaleString()}{" "}
                      characters.
                    </p>
                  )}
                  {document.wasCut && (
                    <p className="mt-1 text-xs text-amber-500">
                      Very long document: only the first part of its text was saved.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(document)}
                  disabled={working}
                  aria-label={`Delete ${document.name}`}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-soft transition hover:bg-surface-2 hover:text-rose-500 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {ACTIONS.map(({ key, label, icon: Icon }) => {
                  const isThisBusy = busy?.id === document.id && busy?.action === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => startChat(document, key)}
                      disabled={working}
                      className="btn btn-outline"
                    >
                      {isThisBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                      {label}
                    </button>
                  );
                })}
              </div>

              {busy?.id === document.id && busy.action !== "chat" && (
                <p className="mt-2 text-xs text-ink-soft">
                  Working on it. This can take up to a minute for long documents.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Delete this document?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" and all chats about it will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}