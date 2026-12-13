import { useEffect, useRef } from "react";
import { Loader2, Send } from "lucide-react";

const MAX_LENGTH = 10000;

export default function ChatComposer({ value, onChange, onSend, loading, busy, error }) {
  const textareaRef = useRef(null);

  // The box grows with the text, up to a limit
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [value]);

  const handleKeyDown = (event) => {
    // Enter sends, Shift+Enter adds a new line.
    // isComposing: do not send while a Tamil (or other) input method is still choosing letters.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!busy && !loading && value.trim()) onSend();
    }
  };

  return (
    <div className="border-t border-line p-3 sm:p-4">
      {error && <p className="mb-2 text-xs font-medium text-rose-500">{error}</p>}

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={MAX_LENGTH}
          disabled={loading}
          placeholder="Message OmniBuddy..."
          aria-label="Message"
          className="max-h-40 min-h-[44px] flex-1 resize-none rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/40 disabled:opacity-60"
        />
        <button
          type="button"
          onClick={onSend}
          disabled={busy || loading || !value.trim()}
          aria-label="Send message"
          className="btn btn-primary h-11"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-1.5 flex justify-between text-[11px] text-ink-soft">
        <span>Enter to send, Shift+Enter for a new line</span>
        {value.length > 8000 && (
          <span>
            {value.length} / {MAX_LENGTH}
          </span>
        )}
      </div>
    </div>
  );
}