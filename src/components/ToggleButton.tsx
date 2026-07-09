"use client";

import { useEffect, useState, useTransition } from "react";
import { toggleAttendance } from "@/app/actions/attendance";
import { formatDuration, msUntilQualifying, QUALIFYING_HOURS } from "@/lib/attendance";

interface Props {
  checkedIn: boolean;
  since: Date | null;
  todayMs: number;
  timezone: string;
}

export function ToggleButton({ checkedIn, since, todayMs, timezone }: Props) {
  const [isPending, startTransition] = useTransition();
  const [loadedAt] = useState(() => Date.now());
  const [tick, setTick] = useState(() => Date.now());

  useEffect(() => {
    if (!checkedIn) return;
    const interval = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [checkedIn]);

  const displayedMs = checkedIn ? todayMs + Math.max(0, tick - loadedAt) : todayMs;
  const qualifies = displayedMs >= QUALIFYING_HOURS * 60 * 60 * 1000;
  const remaining = msUntilQualifying(displayedMs);

  function handleClick() {
    startTransition(() => {
      toggleAttendance();
    });
  }

  const sinceLabel = since
    ? since.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: timezone,
      })
    : null;

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        onClick={handleClick}
        disabled={isPending}
        className={`pixel-border w-56 h-56 sm:w-64 sm:h-64 flex flex-col items-center justify-center gap-3 pixel-font transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-70 ${
          checkedIn
            ? "bg-flannel-500 text-cream-50"
            : "bg-forest-700 text-cream-50"
        }`}
      >
        <span className="text-3xl sm:text-4xl" aria-hidden>
          {checkedIn ? "🪵" : "🪓"}
        </span>
        <span className="text-sm sm:text-base text-center px-4 whitespace-pre-line">
          {checkedIn ? "I'M\nLEAVING" : "I'M\nIN"}
        </span>
      </button>

      <div className="text-center space-y-1">
        {checkedIn && sinceLabel && (
          <p className="text-sm text-ink/80">In since {sinceLabel}</p>
        )}
        <p className="pixel-font text-xs sm:text-sm text-ink">
          {formatDuration(displayedMs)} today
        </p>
        <p className="text-sm text-ink/70">
          {qualifies
            ? "This day qualifies!"
            : `${formatDuration(remaining)} to qualify`}
        </p>
      </div>
    </div>
  );
}
