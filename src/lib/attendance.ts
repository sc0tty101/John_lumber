import { toZonedTime, format as formatInTz } from "date-fns-tz";

/** Cumulative hours in office (across all sessions in a day) needed to qualify. */
export const QUALIFYING_HOURS = 5;

/** Qualifying days required per month unless a MonthlyTarget override exists. */
export const DEFAULT_MONTHLY_TARGET = 8;

/** A session still open past this many hours is considered forgotten. */
export const AUTO_CLOSE_AFTER_HOURS = 16;

/** A repeat toggle within this window of the last state change is treated as a double-tap and ignored. */
export const TOGGLE_DEBOUNCE_MS = 3000;

export const QUALIFYING_MS = QUALIFYING_HOURS * 60 * 60 * 1000;

/** Default wall-clock times used when logging a missed day without custom times. */
export const DEFAULT_DAY_START = "09:00";
export const DEFAULT_DAY_END = "17:00";

export interface AttendanceSessionLike {
  id: string;
  checkIn: Date;
  checkOut: Date | null;
  autoClosed: boolean;
  edited: boolean;
}

export interface DaySummary {
  /** "YYYY-MM-DD" in the user's timezone. */
  dayKey: string;
  totalMs: number;
  qualifies: boolean;
  autoClosed: boolean;
  edited: boolean;
  sessions: AttendanceSessionLike[];
}

export interface MonthSummary {
  year: number;
  month: number; // 1-12
  target: number;
  qualifyingDays: number;
  days: DaySummary[];
}

/** "YYYY-MM-DD" for the given instant, in the given IANA timezone. */
export function dayKeyInTimezone(date: Date, timezone: string): string {
  return formatInTz(toZonedTime(date, timezone), "yyyy-MM-dd", { timeZone: timezone });
}

/** Shifts a "YYYY-MM-DD" day key by a number of days. */
export function shiftDayKey(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Human label for a day key, e.g. "Tue 8 Jul". Deliberately locale-independent
 * so server and client render the exact same text (no hydration mismatches).
 */
export function dayKeyLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAYS[date.getUTCDay()]} ${d} ${MONTHS[m - 1]}`;
}

/** Formats an instant as a `<input type="datetime-local">` value, in the given IANA timezone. */
export function toDatetimeLocalValue(date: Date, timezone: string): string {
  return formatInTz(toZonedTime(date, timezone), "yyyy-MM-dd'T'HH:mm", { timeZone: timezone });
}

/**
 * Duration of a session in ms. Open sessions are measured against `now`.
 * A session's entire duration is attributed to the calendar day it started on,
 * even if it crosses midnight (documented simplification).
 */
export function sessionDurationMs(
  session: Pick<AttendanceSessionLike, "checkIn" | "checkOut">,
  now: Date = new Date()
): number {
  const end = session.checkOut ?? now;
  return Math.max(0, end.getTime() - session.checkIn.getTime());
}

/** Groups sessions by local calendar day and sums their durations. */
export function groupSessionsByDay(
  sessions: AttendanceSessionLike[],
  timezone: string,
  now: Date = new Date()
): DaySummary[] {
  const byDay = new Map<string, AttendanceSessionLike[]>();

  for (const session of sessions) {
    const dayKey = dayKeyInTimezone(session.checkIn, timezone);
    const bucket = byDay.get(dayKey);
    if (bucket) {
      bucket.push(session);
    } else {
      byDay.set(dayKey, [session]);
    }
  }

  const days: DaySummary[] = [];
  for (const [dayKey, daySessions] of byDay) {
    const totalMs = daySessions.reduce((sum, s) => sum + sessionDurationMs(s, now), 0);
    days.push({
      dayKey,
      totalMs,
      qualifies: totalMs >= QUALIFYING_MS,
      autoClosed: daySessions.some((s) => s.autoClosed),
      edited: daySessions.some((s) => s.edited),
      sessions: daySessions.sort((a, b) => a.checkIn.getTime() - b.checkIn.getTime()),
    });
  }

  return days.sort((a, b) => a.dayKey.localeCompare(b.dayKey));
}

/** Resolves the qualifying-day target for a month, given an optional override. */
export function resolveMonthlyTarget(overrideRequiredDays: number | null | undefined): number {
  return overrideRequiredDays ?? DEFAULT_MONTHLY_TARGET;
}

/** Builds a full month summary from a user's sessions and an optional target override. */
export function buildMonthSummary(
  sessions: AttendanceSessionLike[],
  year: number,
  month: number,
  timezone: string,
  overrideRequiredDays: number | null | undefined,
  now: Date = new Date()
): MonthSummary {
  const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
  const monthSessions = sessions.filter(
    (s) => dayKeyInTimezone(s.checkIn, timezone).startsWith(monthPrefix)
  );
  const days = groupSessionsByDay(monthSessions, timezone, now);
  const qualifyingDays = days.filter((d) => d.qualifies).length;

  return {
    year,
    month,
    target: resolveMonthlyTarget(overrideRequiredDays),
    qualifyingDays,
    days,
  };
}

/** Milliseconds remaining until a day qualifies, floored at 0. */
export function msUntilQualifying(totalMs: number): number {
  return Math.max(0, QUALIFYING_MS - totalMs);
}

export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

/** Whether an open session has been open long enough to be considered forgotten. */
export function isForgotten(checkIn: Date, now: Date = new Date()): boolean {
  return now.getTime() - checkIn.getTime() >= AUTO_CLOSE_AFTER_HOURS * 60 * 60 * 1000;
}

/** { year, month, day } for "now" as observed in the given timezone. */
export function currentLocalDate(
  timezone: string,
  now: Date = new Date()
): { year: number; month: number; day: number } {
  const dayKey = dayKeyInTimezone(now, timezone);
  const [year, month, day] = dayKey.split("-").map(Number);
  return { year, month, day };
}

/** Number of calendar days remaining in the month (inclusive of today), in the given timezone. */
export function daysRemainingInMonth(
  year: number,
  month: number,
  timezone: string,
  now: Date = new Date()
): number {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const today = currentLocalDate(timezone, now);
  if (today.year !== year || today.month !== month) {
    return daysInMonth;
  }
  return daysInMonth - today.day + 1;
}
