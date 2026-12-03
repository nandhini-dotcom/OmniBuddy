import { Loader2 } from "lucide-react";

export default function FullPageLoader({ label = "Loading..." }) {
  return (
    <div className="grid min-h-screen place-items-center bg-page">
      <div className="flex flex-col items-center gap-3 text-ink-soft">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-sm">{label}</p>
      </div>
    </div>
  );
}