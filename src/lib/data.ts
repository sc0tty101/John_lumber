import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  buildMonthSummary,
  currentLocalDate,
  msUntilQualifying,
  sessionDurationMs,
  type AttendanceSessionLike,
} from "@/lib/attendance";

export interface StatusData {
  checkedIn: boolean;
  since: Date | null;
  todayMs: number;
  todayQualifies: boolean;
  msUntilQualifying: number;
  timezone: string;
}

export async function getStatus(now: Date = new Date()): Promise<StatusData> {
  const user = await requireUser();
  const { year, month } = currentLocalDate(user.timezone, now);

  const monthStart = new Date(Date.UTC(year, month - 1, 1) - 3 * 24 * 60 * 60 * 1000);
  const monthEnd = new Date(Date.UTC(year, month, 1) + 3 * 24 * 60 * 60 * 1000);

  const sessions = await prisma.attendanceSession.findMany({
    where: { userId: user.id, checkIn: { gte: monthStart, lt: monthEnd } },
    orderBy: { checkIn: "asc" },
  });

  const summary = buildMonthSummary(sessions, year, month, user.timezone, undefined, now);
  const todayKey = currentLocalDate(user.timezone, now);
  const todayPrefix = `${todayKey.year}-${String(todayKey.month).padStart(2, "0")}-${String(
    todayKey.day
  ).padStart(2, "0")}`;
  const today = summary.days.find((d) => d.dayKey === todayPrefix);

  const openSession = sessions.find((s) => s.checkOut === null) ?? null;

  return {
    checkedIn: openSession !== null,
    since: openSession?.checkIn ?? null,
    todayMs: today?.totalMs ?? 0,
    todayQualifies: today?.qualifies ?? false,
    msUntilQualifying: msUntilQualifying(today?.totalMs ?? 0),
    timezone: user.timezone,
  };
}

export async function getMonthData(year: number, month: number) {
  const user = await requireUser();

  const monthStart = new Date(Date.UTC(year, month - 1, 1) - 3 * 24 * 60 * 60 * 1000);
  const monthEnd = new Date(Date.UTC(year, month, 1) + 3 * 24 * 60 * 60 * 1000);

  const [sessions, override] = await Promise.all([
    prisma.attendanceSession.findMany({
      where: { userId: user.id, checkIn: { gte: monthStart, lt: monthEnd } },
      orderBy: { checkIn: "asc" },
    }),
    prisma.monthlyTarget.findUnique({
      where: { userId_year_month: { userId: user.id, year, month } },
    }),
  ]);

  const summary = buildMonthSummary(
    sessions as AttendanceSessionLike[],
    year,
    month,
    user.timezone,
    override?.requiredDays
  );

  return {
    summary,
    hasOverride: override !== null,
    timezone: user.timezone,
  };
}

export async function getSessionDurations(sessions: AttendanceSessionLike[], now: Date = new Date()) {
  return sessions.map((s) => ({ id: s.id, ms: sessionDurationMs(s, now) }));
}
