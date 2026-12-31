import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

function badId(id: unknown) {
  const s = String(id ?? "");
  return !s || s === "undefined" || s === "null";
}

async function getParams(ctx: any) {
  const p = ctx?.params;
  return typeof p?.then === "function" ? await p : p;
}

export async function DELETE(req: NextRequest, ctx: any) {
  const isAdmin = req.cookies.get("admin_auth")?.value === "1";
  if (!isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = await getParams(ctx);
  const id = params?.id;

  if (badId(id)) {
    return NextResponse.json({ error: "Valid id is required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("gallery_images").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
