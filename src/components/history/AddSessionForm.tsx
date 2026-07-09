"use client";

import { useActionState } from "react";
import { createManualSession, type ActionState } from "@/app/actions/attendance";

const initialState: ActionState = {};

export function AddSessionForm() {
  const [state, formAction, isPending] = useActionState(createManualSession, initialState);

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
              className="pixel-border-sm bg-panel px-2 py-1 text-sm"
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-xs text-ink/60">Check out</span>
            <input
              type="datetime-local"
              name="checkOut"
              required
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
