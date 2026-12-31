import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(req: NextRequest) {
  try {
    const authed = req.cookies.get("admin_auth")?.value === "1";
    if (!authed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("id,name,slug,sort_order,created_at")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data ?? [], { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error in GET /api/admin/categories" },
      { status: 500 }
    );
  }
}

// Adds a brand-new category. The admin only ever types a display name
// ("Pastries") — the slug used to tag menu items is derived from it here.
export async function POST(req: NextRequest) {
  try {
    const authed = req.cookies.get("admin_auth")?.value === "1";
    if (!authed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

    const name = String(body.name ?? "").trim();
    if (!name) return NextResponse.json({ error: "Category name is required" }, { status: 400 });

    const slug = slugify(name);
    if (!slug) {
      return NextResponse.json(
        { error: "Category name must contain at least one letter or number" },
        { status: 400 }
      );
    }

    // Put new categories after whatever currently has the highest sort_order,
    // so they show up last on the public menu tabs by default.
    const { data: existing } = await supabaseAdmin
      .from("categories")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1);

    const nextSortOrder = (existing?.[0]?.sort_order ?? 0) + 1;

    const { data, error } = await supabaseAdmin
      .from("categories")
      .insert({ name, slug, sort_order: nextSortOrder })
      .select("id,name,slug,sort_order,created_at")
      .single();

    if (error) {
      // Postgres unique-violation code for the slug collision case
      if ((error as any).code === "23505") {
        return NextResponse.json(
          { error: "A category with that name (or a very similar one) already exists" },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error in POST /api/admin/categories" },
      { status: 500 }
    );
  }
}
