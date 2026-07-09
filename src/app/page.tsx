import Link from "next/link";
import { getStatus, getMonthData } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { AppHeader } from "@/components/AppHeader";
import { ToggleButton } from "@/components/ToggleButton";
import { TimezoneSync } from "@/components/TimezoneSync";
import { PixelPanel } from "@/components/PixelPanel";
import { ProgressBar } from "@/components/ProgressBar";
import { currentLocalDate, daysRemainingInMonth } from "@/lib/attendance";

export default async function HomePage() {
  const user = await requireUser();
  const status = await getStatus();
  const { year, month } = currentLocalDate(user.timezone);
  const { summary } = await getMonthData(year, month);
  const remainingDays = daysRemainingInMonth(year, month, user.timezone);
  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="flex flex-col flex-1">
      <AppHeader active="home" />
      <TimezoneSync currentTimezone={user.timezone} manual={user.timezoneManual} />

      <main className="flex-1 flex flex-col items-center gap-6 px-4 py-8 sm:py-12 max-w-lg mx-auto w-full">
        <ToggleButton
          checkedIn={status.checkedIn}
          since={status.since}
          todayMs={status.todayMs}
          timezone={user.timezone}
        />

        <PixelPanel className="w-full">
          <div className="flex items-center justify-between mb-2 gap-2">
            <h2 className="pixel-font text-[9px] sm:text-[11px]">{monthLabel.toUpperCase()}</h2>
            <span className="pixel-font text-[9px] sm:text-[11px] shrink-0">
              {summary.qualifyingDays} / {summary.target} DAYS
            </span>
          </div>
          <ProgressBar value={summary.qualifyingDays} max={summary.target} />
          <p className="text-sm text-ink/70 mt-2">
            {remainingDays} day{remainingDays === 1 ? "" : "s"} left this month ·{" "}
            <Link href="/history" className="underline underline-offset-2">
              see history
            </Link>
          </p>
        </PixelPanel>
      </main>
    </div>
  );
}
