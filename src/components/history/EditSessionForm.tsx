"use client";

import { useActionState } from "react";
import { updateSession, type ActionState } from "@/app/actions/attendance";
import { DeleteSessionButton } from "@/components/history/DeleteSessionButton";

const initialState: ActionState = {};

export function EditSessionForm({
  id,
  checkInValue,
  checkOutValue,
}: {
  id: string;
  checkInValue: string;
  checkOutValue: string;
}) {
  const [state, formAction, isPending] = useActionState(updateSession, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-2 text-sm">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex flex-col gap-0.5">
          <span className="text-xs text-ink/60">Check in</span>
          <input
            type="datetime-local"
            name="checkIn"
            defaultValue={checkInValue}
            required
            className="pixel-border-sm bg-cream-50 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-xs text-ink/60">Check out</span>
          <input
            type="datetime-local"
            name="checkOut"
            defaultValue={checkOutValue}
            className="pixel-border-sm bg-cream-50 px-2 py-1 text-sm"
          />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="pixel-border-sm bg-forest-700 text-cream-50 px-2 py-1 text-xs disabled:opacity-60"
        >
          Save
        </button>
        <DeleteSessionButton id={id} />
      </div>
      {state.error && <p className="text-flannel-600 text-xs">{state.error}</p>}
    </form>
  );
}
