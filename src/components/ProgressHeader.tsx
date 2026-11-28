export function ProgressHeader({ value, max, name }: { value: number; max: number; name: string }) {
  return (
    <div role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="absolute inset-x-0 top-0 h-2 bg-muted">
      <div className="account-progress-fill h-full rounded-r-full transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${(value / max) * 100}%` }} />
    </div>
  );
}
