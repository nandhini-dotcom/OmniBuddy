export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-ink-soft">{label}</p>
          <p className="text-2xl font-bold text-ink">{value}</p>
        </div>
      </div>
      {hint && <p className="mt-2 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}