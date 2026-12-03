import { ChevronDown } from "lucide-react";

export default function SelectField({
  id,
  label,
  icon: Icon,
  error,
  hint,
  children,
  ...selectProps
}) {
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-soft" />
        )}

        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={messageId}
          className={`w-full appearance-none rounded-xl border bg-surface py-2.5 pr-10 text-sm text-ink outline-none transition focus:ring-2 focus:ring-brand/40 disabled:opacity-60 ${
            Icon ? "pl-11" : "pl-4"
          } ${error ? "border-rose-500" : "border-line focus:border-brand"}`}
          {...selectProps}
        >
          {children}
        </select>

        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
      </div>

      {error ? (
        <p id={messageId} className="mt-1.5 text-xs font-medium text-rose-500">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1.5 text-xs text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}