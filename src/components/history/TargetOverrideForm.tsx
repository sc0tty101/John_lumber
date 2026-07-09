"use client";

import { useActionState } from "react";
import { setMonthlyTarget, type ActionState } from "@/app/actions/attendance";
import { DEFAULT_MONTHLY_TARGET } from "@/lib/attendance";

const initialState: ActionState = {};

export function TargetOverrideForm({
  year,
  month,
  currentTarget,
  hasOverride,
}: {
  year: number;
  month: number;
  currentTarget: number;
  hasOverride: boolean;
}) {
  const [state, formAction, isPending] = useActionState(setMonthlyTarget, initialState);

  return (
    <details className="pixel-border-sm bg-cream-50 p-3">
      <summary className="pixel-font text-[9px] sm:text-[10px] cursor-pointer select-none">
        ⋯ ADJUST TARGET FOR THIS MONTH
      </summary>
      <form action={formAction} className="flex flex-wrap items-end gap-3 mt-3 text-sm">
        <input type="hidden" name="year" value={year} />
        <input type="hidden" name="month" value={month} />
        <label className="flex flex-col gap-0.5">
          <span className="text-xs text-ink/60">
            Required days (default {DEFAULT_MONTHLY_TARGET})
          </span>
          <input
            type="number"
            name="requiredDays"
            min={0}
            max={31}
            step={1}
            defaultValue={currentTarget}
            className="pixel-border-sm bg-panel px-2 py-1 text-sm w-20"
          />
        </label>
        <button
          type="submit"
          disabled={isPending}
          className="pixel-border-sm bg-forest-700 text-cream-50 px-3 py-1.5 text-xs disabled:opacity-60"
        >
          Save
        </button>
        {hasOverride && (
          <button
            type="submit"
            name="clear"
            value="1"
            disabled={isPending}
            className="pixel-border-sm bg-cream-200 text-ink px-3 py-1.5 text-xs disabled:opacity-60"
          >
            Clear override
          </button>
        )}
      </form>
      {state.error && <p className="text-flannel-600 text-xs mt-2">{state.error}</p>}
      {state.ok && <p className="text-forest-700 text-xs mt-2">Saved.</p>}
    </details>
  );
}
