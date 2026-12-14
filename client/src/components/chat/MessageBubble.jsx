import { Copy, RefreshCw, Sparkles } from "lucide-react";
import MarkdownContent from "./MarkdownContent.jsx";
import { formatTime } from "../../utils/dates.js";

const actionButton =
  "inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-ink-soft transition hover:bg-surface-2 hover:text-ink";

export default function MessageBubble({
  message,
  showRegenerate = false,
  onCopy,
  onRegenerate,
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-linear-to-br from-indigo-500 to-purple-500 px-4 py-2.5 text-sm leading-relaxed text-white sm:max-w-[75%]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          <p className="mt-1 text-right text-[11px] text-white/70">
            {formatTime(message.createdAt)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
        <Sparkles className="h-4 w-4" />
      </span>

      <div className="min-w-0 max-w-[88%] sm:max-w-[80%]">
        <div className="rounded-2xl rounded-tl-md bg-surface-2 px-4 py-3 text-sm leading-relaxed text-ink">
          <MarkdownContent>{message.content}</MarkdownContent>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1 px-1 text-[11px] text-ink-soft">
          <span>{formatTime(message.createdAt)}</span>
                   {message.providerLabel && !message.isSimulated && (
            <span className="rounded-full border border-line px-2 py-0.5 font-semibold text-brand">
              {message.providerLabel}
            </span>
          )} 
          {message.isSimulated && (
            <span className="rounded-full border border-line px-2 py-0.5 font-semibold text-amber-500">
              Simulated
            </span>
          )}
          <button type="button" onClick={() => onCopy(message.content)} className={actionButton}>
            <Copy className="h-3.5 w-3.5" />
            Copy
          </button>
          {showRegenerate && (
            <button type="button" onClick={onRegenerate} className={actionButton}>
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
          )}
        </div>
      </div>
    </div>
  );
}