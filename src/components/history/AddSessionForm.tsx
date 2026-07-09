"use client";

import { useActionState, useState } from "react";
import { createManualSession, type ActionState } from "@/app/actions/attendance";

const initialState: ActionState = {};

function formatLocalDateTime(date: Date, hours: number, minutes: number) {
  const d = new Date(date);
  d.setHours(hours, minutes, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultSessionTimes() {
  if (typeof window === "undefined") return { checkIn: "", checkOut: "" };
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return {
    checkIn: formatLocalDateTime(yesterday, 9, 0),
    checkOut: formatLocalDateTime(yesterday, 17, 0),
  };
}

export function AddSessionForm() {
  const [state, formAction, isPending] = useActionState(createManualSession, initialState);
  const [{ checkIn, checkOut }, setTimes] = useState(defaultSessionTimes);

  return (
    <details className="pixel-border-sm bg-cream-50 p-3">
      <summary className="pixel-font text-[9px] sm:text-[10px] cursor-pointer select-none">
        + ADD A MISSED DAY
      </summary>
      <form action={formAction} className="flex flex-col gap-3 mt-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex flex-col gap-0.5">
            <span className="text-xs text-ink/60">Check in</span>
            <input
              type="datetime-local"
              name="checkIn"
              required
              value={checkIn}
              onChange={(e) => setTimes((t) => ({ ...t, checkIn: e.target.value }))}
              suppressHydrationWarning
              className="pixel-border-sm bg-panel px-2 py-1 text-sm"
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-xs text-ink/60">Check out</span>
            <input
              type="datetime-local"
              name="checkOut"
              required
              value={checkOut}
              onChange={(e) => setTimes((t) => ({ ...t, checkOut: e.target.value }))}
              suppressHydrationWarning
              className="pixel-border-sm bg-panel px-2 py-1 text-sm"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="pixel-border-sm bg-forest-700 text-cream-50 px-3 py-1.5 text-xs self-start disabled:opacity-60"
        >
          Add session
        </button>
        {state.error && <p className="text-flannel-600 text-xs">{state.error}</p>}
        {state.ok && <p className="text-forest-700 text-xs">Added.</p>}
      </form>
    </details>
  );
}
