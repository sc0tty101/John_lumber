import { describe, expect, it } from "vitest";
import {
  AUTO_CLOSE_AFTER_HOURS,
  buildMonthSummary,
  dayKeyInTimezone,
  dayKeyLabel,
  daysRemainingInMonth,
  formatDuration,
  groupSessionsByDay,
  isForgotten,
  msUntilQualifying,
  QUALIFYING_HOURS,
  resolveMonthlyTarget,
  sessionDurationMs,
  shiftDayKey,
  type AttendanceSessionLike,
} from "@/lib/attendance";

const TZ = "Europe/London";

function session(
  overrides: Partial<AttendanceSessionLike> & Pick<AttendanceSessionLike, "checkIn" | "checkOut">
): AttendanceSessionLike {
  return {
    id: Math.random().toString(36),
    autoClosed: false,
    edited: false,
    ...overrides,
  };
}

describe("shiftDayKey", () => {
  it("shifts backwards across a month boundary", () => {
    expect(shiftDayKey("2026-07-01", -1)).toBe("2026-06-30");
  });

  it("shifts backwards across a year boundary", () => {
    expect(shiftDayKey("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("shifts forwards across a leap day", () => {
    expect(shiftDayKey("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("dayKeyLabel", () => {
  it("formats a day key with its weekday", () => {
    expect(dayKeyLabel("2026-07-08")).toBe("Wed 8 Jul");
  });

  it("is stable regardless of environment locale", () => {
    expect(dayKeyLabel("2025-12-31")).toBe("Wed 31 Dec");
  });
});

describe("dayKeyInTimezone", () => {
  it("buckets by local calendar day, not UTC day", () => {
    // 2026-01-15 23:30 in London is still 2026-01-15 local time in winter (GMT).
    const date = new Date("2026-01-15T23:30:00Z");
    expect(dayKeyInTimezone(date, TZ)).toBe("2026-01-15");
  });

  it("handles a timezone that shifts the date relative to UTC", () => {
    // 2026-01-15 23:30 UTC is 2026-01-16 in Tokyo (UTC+9).
    const date = new Date("2026-01-15T23:30:00Z");
    expect(dayKeyInTimezone(date, "Asia/Tokyo")).toBe("2026-01-16");
  });
});

describe("sessionDurationMs", () => {
  it("measures a closed session", () => {
    const s = session({
      checkIn: new Date("2026-01-15T09:00:00Z"),
      checkOut: new Date("2026-01-15T12:00:00Z"),
    });
    expect(sessionDurationMs(s)).toBe(3 * 60 * 60 * 1000);
  });

  it("measures an open session against `now`", () => {
    const s = session({ checkIn: new Date("2026-01-15T09:00:00Z"), checkOut: null });
    const now = new Date("2026-01-15T10:30:00Z");
    expect(sessionDurationMs(s, now)).toBe(90 * 60 * 1000);
  });
});

describe("groupSessionsByDay / qualifying rule", () => {
  it("qualifies a day when cumulative sessions reach the threshold, not one alone", () => {
    const sessions = [
      session({
        checkIn: new Date("2026-01-15T08:00:00Z"),
        checkOut: new Date("2026-01-15T11:00:00Z"),
      }), // 3h
      session({
        checkIn: new Date("2026-01-15T12:00:00Z"),
        checkOut: new Date("2026-01-15T14:30:00Z"),
      }), // 2.5h
    ];
    const [day] = groupSessionsByDay(sessions, TZ);
    expect(day.totalMs).toBe(5.5 * 60 * 60 * 1000);
    expect(day.qualifies).toBe(true);
  });

  it("does not qualify below the threshold", () => {
    const sessions = [
      session({
        checkIn: new Date("2026-01-15T08:00:00Z"),
        checkOut: new Date("2026-01-15T11:59:00Z"),
      }),
    ];
    const [day] = groupSessionsByDay(sessions, TZ);
    expect(day.totalMs).toBeLessThan(QUALIFYING_HOURS * 60 * 60 * 1000);
    expect(day.qualifies).toBe(false);
  });

  it("attributes a midnight-crossing session entirely to its start day", () => {
    const sessions = [
      session({
        checkIn: new Date("2026-01-15T22:00:00Z"),
        checkOut: new Date("2026-01-16T04:00:00Z"),
      }),
    ];
    const days = groupSessionsByDay(sessions, TZ);
    expect(days).toHaveLength(1);
    expect(days[0].dayKey).toBe("2026-01-15");
    expect(days[0].totalMs).toBe(6 * 60 * 60 * 1000);
  });

  it("surfaces autoClosed and edited flags at the day level", () => {
    const sessions = [
      session({
        checkIn: new Date("2026-01-15T08:00:00Z"),
        checkOut: new Date("2026-01-15T09:00:00Z"),
        edited: true,
      }),
      session({
        checkIn: new Date("2026-01-15T10:00:00Z"),
        checkOut: new Date("2026-01-15T18:00:00Z"),
        autoClosed: true,
      }),
    ];
    const [day] = groupSessionsByDay(sessions, TZ);
    expect(day.edited).toBe(true);
    expect(day.autoClosed).toBe(true);
  });
});

describe("resolveMonthlyTarget", () => {
  it("falls back to the default when there is no override", () => {
    expect(resolveMonthlyTarget(undefined)).toBe(8);
    expect(resolveMonthlyTarget(null)).toBe(8);
  });

  it("uses the override when present, including zero", () => {
    expect(resolveMonthlyTarget(6)).toBe(6);
    expect(resolveMonthlyTarget(0)).toBe(0);
  });
});

describe("buildMonthSummary", () => {
  it("counts qualifying days within the month and ignores other months", () => {
    const sessions = [
      session({
        checkIn: new Date("2026-01-05T08:00:00Z"),
        checkOut: new Date("2026-01-05T16:00:00Z"),
      }), // qualifies
      session({
        checkIn: new Date("2026-01-06T08:00:00Z"),
        checkOut: new Date("2026-01-06T09:00:00Z"),
      }), // doesn't qualify
      session({
        checkIn: new Date("2026-02-05T08:00:00Z"),
        checkOut: new Date("2026-02-05T16:00:00Z"),
      }), // different month
    ];
    const summary = buildMonthSummary(sessions, 2026, 1, TZ, undefined);
    expect(summary.qualifyingDays).toBe(1);
    expect(summary.target).toBe(8);
    expect(summary.days).toHaveLength(2);
  });

  it("applies a monthly target override", () => {
    const summary = buildMonthSummary([], 2026, 12, TZ, 6);
    expect(summary.target).toBe(6);
  });
});

describe("msUntilQualifying / formatDuration", () => {
  it("computes remaining time to reach the threshold", () => {
    expect(msUntilQualifying(2 * 60 * 60 * 1000)).toBe(3 * 60 * 60 * 1000);
  });

  it("floors at zero once past the threshold", () => {
    expect(msUntilQualifying(6 * 60 * 60 * 1000)).toBe(0);
  });

  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(45 * 60 * 1000)).toBe("45m");
    expect(formatDuration(2.5 * 60 * 60 * 1000)).toBe("2h 30m");
  });
});

describe("isForgotten", () => {
  it("flags a session open past the auto-close cutoff", () => {
    const checkIn = new Date("2026-01-15T08:00:00Z");
    const justUnder = new Date(checkIn.getTime() + (AUTO_CLOSE_AFTER_HOURS * 60 - 1) * 60 * 1000);
    const justOver = new Date(checkIn.getTime() + (AUTO_CLOSE_AFTER_HOURS * 60 + 1) * 60 * 1000);
    expect(isForgotten(checkIn, justUnder)).toBe(false);
    expect(isForgotten(checkIn, justOver)).toBe(true);
  });
});

describe("daysRemainingInMonth", () => {
  it("counts today plus the remaining days in the current month", () => {
    const now = new Date("2026-01-15T12:00:00Z");
    expect(daysRemainingInMonth(2026, 1, TZ, now)).toBe(17);
  });

  it("returns the full month length for a non-current month", () => {
    const now = new Date("2026-01-15T12:00:00Z");
    expect(daysRemainingInMonth(2026, 2, TZ, now)).toBe(28);
  });
});
