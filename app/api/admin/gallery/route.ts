import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const authed = req.cookies.get("admin_auth")?.value === "1";
    if (!authed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

    const image_url = String(body.image_url ?? "").trim();
    const alt_text = body.alt_text ? String(body.alt_text).trim() : "Cake by Moridam Bakes";
    const sort_order = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;

    if (!image_url) return NextResponse.json({ error: "image_url is required" }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from("gallery_images")
      .insert({ image_url, alt_text, sort_order })
      .select("id,image_url,alt_text,sort_order,created_at")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error in POST /api/admin/gallery" },
      { status: 500 }
    );
  }
}
