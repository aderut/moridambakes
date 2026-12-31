import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";
import { friendlyDbError } from "@/app/lib/lagosTime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getParams(ctx: any) {
  const p = ctx?.params;
  return typeof p?.then === "function" ? await p : p;
}

export async function DELETE(_req: NextRequest, ctx: any) {
  try {
    const params = await getParams(ctx);
    const id = params?.id;
    if (!id) return NextResponse.json({ error: "Missing expense id" }, { status: 400 });

    const { error } = await supabaseAdmin.from("expenses").delete().eq("id", id);
    if (error) return NextResponse.json({ error: friendlyDbError(error) }, { status: 500 });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to delete expense" }, { status: 500 });
  }
}
