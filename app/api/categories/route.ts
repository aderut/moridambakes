import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public read-only list of categories, used by the homepage and /menu
// to build tabs/sections without hardcoding "cakes" / "smallchops".
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("id,name,slug,sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? [], { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error in /api/categories" },
      { status: 500 }
    );
  }
}
