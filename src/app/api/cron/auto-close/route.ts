import { NextResponse } from "next/server";
import { autoCloseForgottenSessions } from "@/lib/auto-close";

/**
 * Closes forgotten check-ins. Intended to be hit by a scheduled job (e.g. a
 * Railway Cron Schedule) roughly once an hour. Protected by a shared secret
 * since it acts across all users, not a single authenticated session.
 */
async function handler(request: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization");

  if (!secret || provided !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await autoCloseForgottenSessions();
  return NextResponse.json(result);
}

export const GET = handler;
export const POST = handler;
