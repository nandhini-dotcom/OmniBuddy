import { Sparkles } from "lucide-react";

export default function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5" role="status" aria-label="OmniBuddy is typing">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 text-white">
        <Sparkles className="h-4 w-4" />
      </span>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md bg-surface-2 px-4 py-3.5">
        <span className="h-2 w-2 animate-bounce rounded-full bg-ink-soft" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-ink-soft [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-ink-soft [animation-delay:300ms]" />
      </div>
    </div>
  );
}