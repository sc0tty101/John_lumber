import "server-only";
import { prisma } from "@/lib/prisma";
import { AUTO_CLOSE_AFTER_HOURS, isForgotten } from "@/lib/attendance";

/**
 * Closes any session still open past AUTO_CLOSE_AFTER_HOURS, flagging it for
 * review. Caps the recorded duration at the cutoff rather than "now", so a
 * late cron run doesn't inflate the day's hours.
 */
export async function autoCloseForgottenSessions(now: Date = new Date()) {
  const openSessions = await prisma.attendanceSession.findMany({
    where: { checkOut: null },
  });

  const toClose = openSessions.filter((s) => isForgotten(s.checkIn, now));

  await Promise.all(
    toClose.map((s) =>
      prisma.attendanceSession.update({
        where: { id: s.id },
        data: {
          checkOut: new Date(s.checkIn.getTime() + AUTO_CLOSE_AFTER_HOURS * 60 * 60 * 1000),
          autoClosed: true,
        },
      })
    )
  );

  return { closed: toClose.length };
}
