import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("cake_inquiries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ inquiries: data ?? [] }, { status: 200 });
  } catch (e: any) {
    console.error("ADMIN INQUIRIES GET ERROR:", e);
    return NextResponse.json({ error: e?.message || "Failed to load inquiries" }, { status: 500 });
  }
}
