import Link from "next/link";
import { getMonthData } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { AppHeader } from "@/components/AppHeader";
import { PixelPanel } from "@/components/PixelPanel";
import { ProgressBar } from "@/components/ProgressBar";
import { DayCard } from "@/components/history/DayCard";
import { AddSessionForm } from "@/components/history/AddSessionForm";
import { TargetOverrideForm } from "@/components/history/TargetOverrideForm";
import { currentLocalDate } from "@/lib/attendance";

function shiftMonth(year: number, month: number, delta: number) {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = currentLocalDate(user.timezone);

  const year = params.y ? Number(params.y) : today.year;
  const month = params.m ? Number(params.m) : today.month;

  const { summary, hasOverride } = await getMonthData(year, month);
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);

  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="flex flex-col flex-1">
      <AppHeader active="history" />

      <main className="flex-1 flex flex-col gap-4 px-4 py-6 sm:py-8 max-w-lg mx-auto w-full">
        <PixelPanel>
          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/history?y=${prev.year}&m=${prev.month}`}
              className="pixel-border-sm bg-cream-100 px-2 py-1 text-sm"
              aria-label="Previous month"
            >
              ←
            </Link>
            <h1 className="pixel-font text-[10px] sm:text-xs text-center">
              {monthLabel.toUpperCase()}
            </h1>
            <Link
              href={`/history?y=${next.year}&m=${next.month}`}
              className="pixel-border-sm bg-cream-100 px-2 py-1 text-sm"
              aria-label="Next month"
            >
              →
            </Link>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-ink/70">Qualifying days</span>
              <span className="pixel-font text-[9px] sm:text-[10px]">
                {summary.qualifyingDays} / {summary.target}
              </span>
            </div>
            <ProgressBar value={summary.qualifyingDays} max={summary.target} />
          </div>
        </PixelPanel>

        <TargetOverrideForm
          year={year}
          month={month}
          currentTarget={summary.target}
          hasOverride={hasOverride}
        />

        <div className="flex flex-col gap-2">
          {summary.days.length === 0 && (
            <p className="text-sm text-ink/60 text-center py-6">No sessions logged yet.</p>
          )}
          {[...summary.days].reverse().map((day) => (
            <DayCard key={day.dayKey} day={day} timezone={user.timezone} />
          ))}
        </div>

        <AddSessionForm />
      </main>
    </div>
  );
}
