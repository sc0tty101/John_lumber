"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  createManualSession,
  quickAddDay,
  type ActionState,
} from "@/app/actions/attendance";
import {
  DEFAULT_DAY_END,
  DEFAULT_DAY_START,
  dayKeyLabel,
  shiftDayKey,
} from "@/lib/attendance";

const initialState: ActionState = {};

/**
 * One-tap buttons for recent days with nothing logged. Each tap immediately
 * records a default 9:00–17:00 day; the chip disappears once the day is logged.
 */
function QuickAddChips({ days }: { days: string[] }) {
  const [isPending, startTransition] = useTransition();
  const [pendingDay, setPendingDay] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function add(dayKey: string) {
    setPendingDay(dayKey);
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await quickAddDay(dayKey);
      if (result.error) {
        setError(result.error);
      } else {
        setMessage(`Added ${dayKeyLabel(dayKey)} ✓`);
      }
      setPendingDay(null);
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs text-ink/60">
        One tap logs {DEFAULT_DAY_START}–{DEFAULT_DAY_END}:
      </p>
      <div className="flex flex-wrap gap-2">
        {days.map((dayKey) => (
          <button
            key={dayKey}
            type="button"
            disabled={isPending}
            onClick={() => add(dayKey)}
            className="pixel-border-sm bg-panel px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60"
          >
            {pendingDay === dayKey ? "Adding…" : `+ ${dayKeyLabel(dayKey)}`}
          </button>
        ))}
      </div>
      {message && <p className="text-forest-700 text-xs">{message}</p>}
      {error && <p className="text-flannel-600 text-xs">{error}</p>}
    </div>
  );
}

/**
 * `defaultDate` comes from the server (computed in the user's timezone) so the
 * server and client render identical markup. Deriving it on the client caused a
 * hydration mismatch that left the submit button permanently disabled.
 */
export function AddSessionForm({
  defaultDate,
  suggestedDays,
}: {
  defaultDate: string;
  suggestedDays: string[];
}) {
  const [state, formAction, isPending] = useActionState(createManualSession, initialState);
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState(DEFAULT_DAY_START);
  const [endTime, setEndTime] = useState(DEFAULT_DAY_END);
  const [showCustomTimes, setShowCustomTimes] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Once a day is added, queue up the day before it: backfilling missed days
  // is almost always a walk backwards through consecutive days.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.ok) {
      setDate((d) => (d ? shiftDayKey(d, -1) : d));
    }
  }

  useEffect(() => {
    if (state.ok) {
      dateInputRef.current?.focus();
    }
  }, [state]);

  return (
    <section className="pixel-border-sm bg-cream-50 p-3 flex flex-col gap-3">
      <h2 className="pixel-font text-[9px] sm:text-[10px]">+ ADD A MISSED DAY</h2>

      {suggestedDays.length > 0 && <QuickAddChips days={suggestedDays} />}

      <details>
        <summary className="text-xs text-ink/60 underline cursor-pointer select-none">
          Pick another date or custom times
        </summary>
        <form action={formAction} className="flex flex-col gap-3 mt-3 text-sm">
          <input type="hidden" name="checkIn" value={date ? `${date}T${startTime}` : ""} />
          <input type="hidden" name="checkOut" value={date ? `${date}T${endTime}` : ""} />
          <label className="flex flex-col gap-0.5 self-start">
            <span className="text-xs text-ink/60">Date</span>
            <input
              ref={dateInputRef}
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pixel-border-sm bg-panel px-2 py-1 text-sm"
            />
          </label>

          {showCustomTimes ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex flex-col gap-0.5">
                <span className="text-xs text-ink/60">Check in</span>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="pixel-border-sm bg-panel px-2 py-1 text-sm"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-xs text-ink/60">Check out</span>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="pixel-border-sm bg-panel px-2 py-1 text-sm"
                />
              </label>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowCustomTimes(true)}
              className="text-xs text-ink/60 underline self-start"
            >
              {startTime}–{endTime} · change times
            </button>
          )}

          <button
            type="submit"
            disabled={isPending || !date}
            className="pixel-border-sm bg-forest-700 text-cream-50 px-3 py-1.5 text-xs self-start disabled:opacity-60"
          >
            Add session
          </button>
          {state.error && <p className="text-flannel-600 text-xs">{state.error}</p>}
          {state.ok && (
            <p className="text-forest-700 text-xs">Added. Previous day queued up — add another?</p>
          )}
        </form>
      </details>
    </section>
  );
}
