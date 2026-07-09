"use client";

import { useEffect } from "react";
import { updateTimezone } from "@/app/actions/attendance";

/** Silently keeps the stored timezone in sync with the browser's, unless the user has set it by hand. */
export function TimezoneSync({
  currentTimezone,
  manual,
}: {
  currentTimezone: string;
  manual: boolean;
}) {
  useEffect(() => {
    if (manual) return;
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected && detected !== currentTimezone) {
      updateTimezone(detected);
    }
  }, [currentTimezone, manual]);

  return null;
}
