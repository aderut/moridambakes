import { NextResponse } from "next/server";
import { sendWeeklyDigest } from "@/app/lib/weeklyDigest";

export const runtime = "nodejs";

// Vercel Cron calls this on a schedule (see vercel.json) — it can't carry
// your admin login cookie, so it's protected with a separate secret
// instead. Vercel automatically sends this header for its own cron calls
// once CRON_SECRET is set in your environment variables.
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  const expected = `Bearer ${process.env.CRON_SECRET}`;

  if (!process.env.CRON_SECRET || auth !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await sendWeeklyDigest();
    return NextResponse.json(result);
  } catch (e: any) {
    console.error("Scheduled weekly digest failed:", e?.message);
    return NextResponse.json({ error: e?.message || "Failed to send digest" }, { status: 500 });
  }
}
