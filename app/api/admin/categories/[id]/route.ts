import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getParams(ctx: any) {
  const p = ctx?.params;
  return typeof p?.then === "function" ? await p : p;
}

export async function DELETE(req: NextRequest, ctx: any) {
  try {
    const authed = req.cookies.get("admin_auth")?.value === "1";
    if (!authed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const params = await getParams(ctx);
    const id = params?.id;
    if (!id) return NextResponse.json({ error: "Missing category id" }, { status: 400 });

    const { data: category, error: findErr } = await supabaseAdmin
      .from("categories")
      .select("id, slug, name")
      .eq("id", id)
      .maybeSingle();

    if (findErr) return NextResponse.json({ error: findErr.message }, { status: 500 });
    if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });

    // Refuse to delete a category that menu items still use — otherwise
    // those items would be left with a category tag that matches nothing,
    // and would silently disappear from every tab on /menu.
    const { count, error: countErr } = await supabaseAdmin
      .from("menu_items")
      .select("id", { count: "exact", head: true })
      .eq("category", category.slug);

    if (countErr) return NextResponse.json({ error: countErr.message }, { status: 500 });

    if (count && count > 0) {
      return NextResponse.json(
        {
          error: `"${category.name}" is still used by ${count} menu item${
            count === 1 ? "" : "s"
          }. Move those items to another category first, then delete it.`,
        },
        { status: 409 }
      );
    }

    const { error: deleteErr } = await supabaseAdmin.from("categories").delete().eq("id", id);
    if (deleteErr) return NextResponse.json({ error: deleteErr.message }, { status: 500 });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error in DELETE /api/admin/categories/[id]" },
      { status: 500 }
    );
  }
}
