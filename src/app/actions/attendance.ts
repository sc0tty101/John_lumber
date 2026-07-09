"use server";

import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  DEFAULT_DAY_END,
  DEFAULT_DAY_START,
  TOGGLE_DEBOUNCE_MS,
} from "@/lib/attendance";

function refresh() {
  revalidatePath("/");
  revalidatePath("/history");
}

/** The single check-in / check-out action. Debounced against accidental double-taps. */
export async function toggleAttendance() {
  const user = await requireUser();
  const now = new Date();

  const openSession = await prisma.attendanceSession.findFirst({
    where: { userId: user.id, checkOut: null },
    orderBy: { checkIn: "desc" },
  });

  if (openSession) {
    if (now.getTime() - openSession.checkIn.getTime() < TOGGLE_DEBOUNCE_MS) {
      return;
    }
    await prisma.attendanceSession.update({
      where: { id: openSession.id },
      data: { checkOut: now },
    });
  } else {
    const lastClosed = await prisma.attendanceSession.findFirst({
      where: { userId: user.id, checkOut: { not: null } },
      orderBy: { checkOut: "desc" },
    });
    if (
      lastClosed?.checkOut &&
      now.getTime() - lastClosed.checkOut.getTime() < TOGGLE_DEBOUNCE_MS
    ) {
      return;
    }
    await prisma.attendanceSession.create({
      data: { userId: user.id, checkIn: now },
    });
  }

  refresh();
}

/** Parses a `datetime-local` input value as wall-clock time in the user's timezone. */
function parseLocalDateTime(value: string, timezone: string): Date {
  return fromZonedTime(value, timezone);
}

export interface ActionState {
  error?: string;
  ok?: boolean;
}

export async function updateSession(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const checkInRaw = String(formData.get("checkIn") ?? "");
  const checkOutRaw = String(formData.get("checkOut") ?? "");

  const existing = await prisma.attendanceSession.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return { error: "Session not found." };
  if (!checkInRaw) return { error: "Check-in time is required." };

  const checkIn = parseLocalDateTime(checkInRaw, user.timezone);
  const checkOut = checkOutRaw ? parseLocalDateTime(checkOutRaw, user.timezone) : null;

  if (checkOut && checkOut.getTime() <= checkIn.getTime()) {
    return { error: "Check-out must be after check-in." };
  }

  if (checkOut === null) {
    const otherOpen = await prisma.attendanceSession.findFirst({
      where: { userId: user.id, checkOut: null, id: { not: id } },
    });
    if (otherOpen) {
      return { error: "You already have another open session. Close it first." };
    }
  }

  await prisma.attendanceSession.update({
    where: { id },
    data: { checkIn, checkOut, edited: true, autoClosed: false },
  });

  refresh();
  return { ok: true };
}

export async function createManualSession(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();
  const checkInRaw = String(formData.get("checkIn") ?? "");
  const checkOutRaw = String(formData.get("checkOut") ?? "");

  if (!checkInRaw || !checkOutRaw) {
    return { error: "Both check-in and check-out are required." };
  }

  const checkIn = parseLocalDateTime(checkInRaw, user.timezone);
  const checkOut = parseLocalDateTime(checkOutRaw, user.timezone);

  if (checkOut.getTime() <= checkIn.getTime()) {
    return { error: "Check-out must be after check-in." };
  }

  await prisma.attendanceSession.create({
    data: { userId: user.id, checkIn, checkOut, edited: true },
  });

  refresh();
  return { ok: true };
}

/** One-tap version of createManualSession: logs a full default day (9:00–17:00). */
export async function quickAddDay(dayKey: string): Promise<ActionState> {
  const user = await requireUser();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
    return { error: "Invalid date." };
  }

  const checkIn = parseLocalDateTime(`${dayKey}T${DEFAULT_DAY_START}`, user.timezone);
  const checkOut = parseLocalDateTime(`${dayKey}T${DEFAULT_DAY_END}`, user.timezone);

  await prisma.attendanceSession.create({
    data: { userId: user.id, checkIn, checkOut, edited: true },
  });

  refresh();
  return { ok: true };
}

export async function deleteSession(id: string) {
  const user = await requireUser();
  const existing = await prisma.attendanceSession.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return;

  await prisma.attendanceSession.delete({ where: { id } });
  refresh();
}

export async function setMonthlyTarget(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();
  const year = Number(formData.get("year"));
  const month = Number(formData.get("month"));
  const clear = formData.get("clear") === "1";

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { error: "Invalid month." };
  }

  if (clear) {
    await prisma.monthlyTarget.deleteMany({ where: { userId: user.id, year, month } });
    refresh();
    return { ok: true };
  }

  const requiredDays = Number(formData.get("requiredDays"));
  if (!Number.isInteger(requiredDays) || requiredDays < 0 || requiredDays > 31) {
    return { error: "Target must be a whole number between 0 and 31." };
  }

  await prisma.monthlyTarget.upsert({
    where: { userId_year_month: { userId: user.id, year, month } },
    update: { requiredDays },
    create: { userId: user.id, year, month, requiredDays },
  });

  refresh();
  return { ok: true };
}

export async function updateTimezone(timezone: string, manual = false) {
  const user = await requireUser();
  const supported = Intl.supportedValuesOf("timeZone");
  if (!supported.includes(timezone)) return;
  if (timezone === user.timezone && manual === user.timezoneManual) return;

  await prisma.user.update({
    where: { id: user.id },
    data: { timezone, timezoneManual: manual },
  });
  refresh();
}
