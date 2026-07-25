import { NextResponse } from "next/server";
import { sendWeeklyDigest } from "@/app/lib/weeklyDigest";

export const runtime = "nodejs";

// Protected automatically — this route is under /api/admin/*, which the
// middleware already requires a valid admin login for.
export async function POST() {
  try {
    const result = await sendWeeklyDigest();
    return NextResponse.json(result);
  } catch (e: any) {
    console.error("Weekly digest send failed:", e?.message);
    return NextResponse.json({ error: e?.message || "Failed to send digest" }, { status: 500 });
  }
}
