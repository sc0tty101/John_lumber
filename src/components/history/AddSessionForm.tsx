"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createManualSession, type ActionState } from "@/app/actions/attendance";

const initialState: ActionState = {};
const DEFAULT_START_TIME = "09:00";
const DEFAULT_END_TIME = "17:00";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toDateInputValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDate(value: string, days: number) {
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function defaultDate() {
  if (typeof window === "undefined") return "";
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return toDateInputValue(yesterday);
}

export function AddSessionForm() {
  const [state, formAction, isPending] = useActionState(createManualSession, initialState);
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState(DEFAULT_START_TIME);
  const [endTime, setEndTime] = useState(DEFAULT_END_TIME);
  const [showCustomTimes, setShowCustomTimes] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Once a day is added, queue up the day before it: backfilling missed days
  // is almost always a walk backwards through consecutive days.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.ok) {
      setDate((d) => (d ? shiftDate(d, -1) : d));
    }
  }

  useEffect(() => {
    if (state.ok) {
      dateInputRef.current?.focus();
    }
  }, [state]);

  return (
    <details className="pixel-border-sm bg-cream-50 p-3">
      <summary className="pixel-font text-[9px] sm:text-[10px] cursor-pointer select-none">
        + ADD A MISSED DAY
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
            suppressHydrationWarning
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
        {state.ok && <p className="text-forest-700 text-xs">Added. Next day queued up — add another?</p>}
      </form>
    </details>
  );
}
