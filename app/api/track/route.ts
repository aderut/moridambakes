import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Records one page view. Always answers 200 — tracking must never break
// or slow down the real site, so failures are swallowed on purpose.
export async function POST(req: Request) {
  const ok = NextResponse.json({ ok: true }, { status: 200 });

  try {
    const body = await req.json().catch(() => null);
    const visitorId = String(body?.visitorId ?? "").trim().slice(0, 64);
    const path = String(body?.path ?? "").trim().slice(0, 200);

    if (!visitorId || !path.startsWith("/")) return ok;
    if (path.startsWith("/admin") || path.startsWith("/api")) return ok;

    // Ignore search-engine crawlers and link-preview bots
    const ua = req.headers.get("user-agent") ?? "";
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse|vercel|monitor/i.test(ua)) return ok;

    await supabaseAdmin.from("page_views").insert({ visitor_id: visitorId, path });
  } catch {
    // ignore — see note above
  }

  return ok;
}
