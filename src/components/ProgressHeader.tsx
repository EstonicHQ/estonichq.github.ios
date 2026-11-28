export function ProgressHeader({ value, max, label, name }: { value: number; max: number; label: string; name: string }) {
  return (
    <div className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/95 px-4 pb-3 pt-4 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${(value / max) * 100}%` }} />
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">{value}/{max}</span>
      </div>
      <p className="mt-2 text-center text-sm font-medium" aria-live="polite">{label}</p>
    </div>
  );
}
