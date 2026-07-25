import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";

async function getParams(ctx: any) {
  const p = ctx?.params;
  return typeof p?.then === "function" ? await p : p;
}

export async function DELETE(req: NextRequest, ctx: any) {
  const isAdmin = req.cookies.get("admin_auth")?.value === "1";
  if (!isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = await getParams(ctx);
  const id = String(params?.id ?? "");
  if (!id) return NextResponse.json({ error: "Order id is required" }, { status: 400 });

  // Remove order items first (in case there's no cascading delete set up on the FK)
  const { error: itemsError } = await supabaseAdmin.from("order_items").delete().eq("order_id", id);
  if (itemsError) return NextResponse.json({ error: itemsError.message }, { status: 500 });

  const { error } = await supabaseAdmin.from("orders").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
