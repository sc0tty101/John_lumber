export function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 100;

  return (
    <div className="pixel-border-sm bg-cream-100 h-6 w-full overflow-hidden">
      <div
        className="h-full bg-amber-500 transition-[width] duration-500"
        style={{
          width: `${pct}%`,
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent 0 6px, rgba(0,0,0,0.08) 6px 8px)",
        }}
      />
    </div>
  );
}
