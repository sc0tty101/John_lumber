"use client";

import { useTransition } from "react";
import { deleteSession } from "@/app/actions/attendance";

export function DeleteSessionButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        if (confirm("Delete this session?")) {
          startTransition(() => {
            deleteSession(id);
          });
        }
      }}
      className="pixel-border-sm bg-flannel-500 text-cream-50 px-2 py-1 text-xs disabled:opacity-60"
    >
      Delete
    </button>
  );
}
