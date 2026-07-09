import { formatDuration, toDatetimeLocalValue, type DaySummary } from "@/lib/attendance";
import { EditSessionForm } from "@/components/history/EditSessionForm";

export function DayCard({ day, timezone }: { day: DaySummary; timezone: string }) {
  const date = new Date(`${day.dayKey}T00:00:00`);
  const label = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <details className="pixel-border-sm bg-panel">
      <summary className="flex items-center justify-between gap-3 px-3 py-2.5 cursor-pointer select-none">
        <span className="flex items-center gap-2 text-sm">
          <span aria-hidden>{day.qualifies ? "✅" : "❌"}</span>
          <span className="font-semibold">{label}</span>
          {day.autoClosed && (
            <span title="Auto-closed: forgot to check out" aria-label="auto-closed">
              ⚠️
            </span>
          )}
          {day.edited && (
            <span title="Manually edited" aria-label="edited">
              ✎
            </span>
          )}
        </span>
        <span className="text-sm text-ink/70">{formatDuration(day.totalMs)}</span>
      </summary>

      <div className="flex flex-col gap-3 px-3 pb-3 pt-1 border-t-2 border-ink/20">
        {day.sessions.map((session) => (
          <EditSessionForm
            key={session.id}
            id={session.id}
            checkInValue={toDatetimeLocalValue(session.checkIn, timezone)}
            checkOutValue={
              session.checkOut ? toDatetimeLocalValue(session.checkOut, timezone) : ""
            }
          />
        ))}
      </div>
    </details>
  );
}
