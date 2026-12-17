import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Image as ImageIcon,
  Info,
  Loader2,
  Send,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import FormAlert from "../../components/common/FormAlert.jsx";
import MarkdownContent from "../../components/chat/MarkdownContent.jsx";
import useToast from "../../hooks/useToast.js";
import { getHealth } from "../../services/healthService.js";
import { analyzeImage } from "../../services/imageService.js";
import { copyText } from "../../utils/clipboard.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";
import { formatBytes } from "../../utils/files.js";
import { prepareImage } from "../../utils/imageResize.js";

const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024; // before the browser shrinks it
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_QUESTION = 2000;
const HISTORY_TURNS = 8;

const QUICK_QUESTIONS = [
  "Describe this image in detail.",
  "Read all the text in this image.",
  "Explain what is happening here in simple words.",
  "What is unusual or important in this image?",
];

const checkFile = (file) => {
  if (!ALLOWED_TYPES.includes(file.type)) {
    if (/heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)) {
      return "HEIC photos are not supported by most browsers. Export or save the photo as JPG first.";
    }
    return "Unsupported image. Use a JPG, PNG, WebP or GIF image.";
  }
  if (file.size === 0) return "The image is empty.";
  if (file.size > MAX_ORIGINAL_BYTES) {
    return `The image is too large. The limit is ${formatBytes(MAX_ORIGINAL_BYTES)}.`;
  }
  return "";
};

export default function Images() {
  const toast = useToast();
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const idRef = useRef(0);

  const [image, setImage] = useState(null); // { blob, url, width, height, name, originalBytes }
  const [preparing, setPreparing] = useState(false);
  const [turns, setTurns] = useState([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [aiMode, setAiMode] = useState("");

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

  // Frees the preview picture when it is replaced or the page is left
  useEffect(
    () => () => {
      if (image?.url) URL.revokeObjectURL(image.url);
    },
    [image]
  );

  // Keep the newest answer in view
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, asking]);

  const working = preparing || asking;

  const handleFile = async (file) => {
    if (!file || working) return;

    const problem = checkFile(file);
    if (problem) {
      setError(problem);
      return;
    }

    setPreparing(true);
    setError("");

    try {
      const prepared = await prepareImage(file);
      setImage({
        blob: prepared.blob,
        url: URL.createObjectURL(prepared.blob),
        width: prepared.width,
        height: prepared.height,
        name: file.name,
        originalBytes: file.size,
      });
      setTurns([]);
      setQuestion("");
    } catch (err) {
      setError(err.message);
    } finally {
      setPreparing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const removeImage = () => {
    if (asking) return;
    setImage(null);
    setTurns([]);
    setQuestion("");
    setError("");
  };

  const ask = async (text) => {
    const content = (text ?? question).trim();
    if (!image || !content || asking) return;

    if (content.length > MAX_QUESTION) {
      setError(`Question must be ${MAX_QUESTION} characters or fewer.`);
      return;
    }

    // Earlier questions and answers (text only) give the AI context for follow-ups
    const history = turns.slice(-HISTORY_TURNS).map((turn) => ({
      role: turn.role,
      content: turn.content.slice(0, 4000),
    }));

    idRef.current += 1;
    const userTurn = { id: idRef.current, role: "user", content };

    setAsking(true);
    setError("");
    setQuestion("");
    setTurns((current) => [...current, userTurn]);

    try {
      const data = await analyzeImage({ blob: image.blob, question: content, history });
      idRef.current += 1;
      setTurns((current) => [
        ...current,
        {
          id: idRef.current,
          role: "assistant",
          content: data.answer,
          simulated: Boolean(data.simulated),
          provider: data.provider,
        },
      ]);
    } catch (err) {
      // Take the question back so nothing is lost
      setTurns((current) => current.filter((turn) => turn.id !== userTurn.id));
      setQuestion(content);
      setError(getFieldErrors(err).question || getErrorMessage(err));
    } finally {
      setAsking(false);
    }
  };

  const handleKeyDown = (event) => {
    // Enter sends, Shift+Enter adds a new line. Not while a Tamil keyboard is still choosing letters.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask();
    }
  };

  const handleCopy = async (text) => {
    const copied = await copyText(text);
    if (copied) toast.success("Copied to clipboard.");
    else toast.error("Could not copy. Select the text and copy it manually.");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink">Image assistant</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Upload a picture and ask what it shows, what its text says, or to explain it.
        </p>
      </div>

      {aiMode === "mock" && (
        <div className="card flex items-start gap-3 p-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
            <span className="font-semibold text-ink">Development mode.</span> No AI provider is
            connected, so the picture is not really analysed. Connect Gemini or Claude in{" "}
            <code className="rounded bg-surface-2 px-1">server/.env</code> to use this page for
            real.
          </p>
        </div>
      )}

      <div className="card flex items-start gap-3 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-xs leading-relaxed text-ink-soft sm:text-sm">
          <span className="font-semibold text-ink">Your privacy.</span> Your picture is shrunk on
          your own device, which also removes hidden photo details like location. It is not saved
          anywhere. It is sent to the AI provider that answers, and everything here disappears when
          you leave the page.
        </p>
      </div>

      <FormAlert message={error} />

      {!image ? (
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
            {preparing ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <ImageIcon className="h-6 w-6" />
            )}
          </span>
          <p className="mt-4 font-semibold text-ink">
            {preparing ? "Preparing your image..." : "Drop a picture here, or choose one"}
          </p>
          <p className="mt-1 text-sm text-ink-soft">JPG, PNG, WebP or GIF. One image at a time.</p>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={working}
            className="btn btn-primary mt-5"
          >
            <Upload className="h-4 w-4" />
            Choose an image
          </button>
        </div>
      ) : (
        <>
          <div className="card p-3 sm:p-4">
            <div className="flex items-start gap-3">
              <img
                src={image.url}
                alt="The picture you uploaded"
                className="h-28 w-28 shrink-0 rounded-xl border border-line bg-surface-2 object-contain sm:h-36 sm:w-36"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{image.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  Sent as {image.width} × {image.height}, {formatBytes(image.blob.size)}
                  {image.originalBytes > image.blob.size
                    ? ` (original ${formatBytes(image.originalBytes)})`
                    : ""}
                </p>
                <button
                  type="button"
                  onClick={removeImage}
                  disabled={asking}
                  className="btn btn-outline mt-3"
                >
                  <X className="h-4 w-4" />
                  Use a different image
                </button>
              </div>
            </div>
          </div>

          {turns.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {QUICK_QUESTIONS.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => ask(quick)}
                  disabled={asking}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-2 disabled:opacity-60"
                >
                  {quick}
                </button>
              ))}
            </div>
          )}

          {turns.length > 0 && (
            <div className="space-y-4" aria-live="polite">
              {turns.map((turn) =>
                turn.role === "user" ? (
                  <div key={turn.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-linear-to-br from-indigo-500 to-purple-500 px-4 py-2.5 text-sm leading-relaxed text-white sm:max-w-[75%]">
                      <p className="whitespace-pre-wrap break-words">{turn.content}</p>
                    </div>
                  </div>
                ) : (
                  <div key={turn.id} className="flex items-start gap-2.5">
                    <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 max-w-[88%] sm:max-w-[80%]">
                      <div className="rounded-2xl rounded-tl-md bg-surface-2 px-4 py-3 text-sm leading-relaxed text-ink">
                        <MarkdownContent>{turn.content}</MarkdownContent>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1 px-1 text-[11px] text-ink-soft">
                        {turn.simulated ? (
                          <span className="rounded-full border border-line px-2 py-0.5 font-semibold text-amber-500">
                            Simulated
                          </span>
                        ) : (
                          turn.provider && (
                            <span className="rounded-full border border-line px-2 py-0.5 font-semibold text-brand">
                              {turn.provider}
                            </span>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(turn.content)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-ink-soft transition hover:bg-surface-2 hover:text-ink"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}

              {asking && (
                <div className="flex items-start gap-2.5" role="status" aria-label="OmniBuddy is looking">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md bg-surface-2 px-4 py-3.5">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-ink-soft" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-ink-soft [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-ink-soft [animation-delay:300ms]" />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>
          )}

          <div className="card p-3 sm:p-4">
            <div className="flex items-end gap-2">
              <textarea
                value={question}
                onChange={(event) => {
                  setQuestion(event.target.value);
                  setError("");
                }}
                onKeyDown={handleKeyDown}
                rows={2}
                maxLength={MAX_QUESTION}
                disabled={asking}
                placeholder="Ask a question about the image..."
                aria-label="Question about the image"
                className="min-h-[44px] flex-1 resize-none rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => ask()}
                disabled={asking || !question.trim()}
                aria-label="Send question"
                className="btn btn-primary h-11"
              >
                {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-ink-soft">
              Enter to send, Shift+Enter for a new line. Each question sends the picture again.
            </p>
          </div>
        </>
      )}
    </div>
  );
}