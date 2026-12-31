import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Shrinks the photos that are ALREADY uploaded (menu + gallery).
// Works a few at a time; the admin button keeps calling it with the next
// offset until everything has been checked. Protected by the admin
// middleware like every /api/admin route.

const BATCH = 5;
const SKIP_UNDER_BYTES = 300 * 1024;
const BUCKET = "menu_images";

type Target = { table: "menu_items" | "gallery_images"; id: string; column: "image" | "image_url"; url: string };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const offset = Math.max(0, Number(body?.offset ?? 0) || 0);

    const [menu, gallery] = await Promise.all([
      supabaseAdmin.from("menu_items").select("id,image").order("created_at", { ascending: true }),
      supabaseAdmin.from("gallery_images").select("id,image_url").order("created_at", { ascending: true }),
    ]);

    const all: Target[] = [
      ...(menu.data ?? []).map((r: any) => ({ table: "menu_items" as const, id: r.id, column: "image" as const, url: String(r.image ?? "") })),
      ...(gallery.data ?? []).map((r: any) => ({ table: "gallery_images" as const, id: r.id, column: "image_url" as const, url: String(r.image_url ?? "") })),
    ].filter((t) => /^https?:\/\/[^/]*supabase\.co\//.test(t.url));

    const slice = all.slice(offset, offset + BATCH);
    let shrunk = 0;
    let savedBytes = 0;
    const problems: string[] = [];

    for (const t of slice) {
      try {
        const res = await fetch(t.url);
        if (!res.ok) throw new Error(`download ${res.status}`);
        const original = Buffer.from(await res.arrayBuffer());
        if (original.length < SKIP_UNDER_BYTES) continue;

        const out = await sharp(original)
          .rotate() // respect phone orientation
          .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
          .flatten({ background: "#ffffff" })
          .jpeg({ quality: 80, mozjpeg: true })
          .toBuffer();

        if (out.length >= original.length * 0.9) continue; // not worth swapping

        const path = `optimized/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const up = await supabaseAdmin.storage.from(BUCKET).upload(path, out, {
          contentType: "image/jpeg",
          cacheControl: "31536000",
          upsert: false,
        });
        if (up.error) throw new Error(up.error.message);

        const { data: pub } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
        const upd = await supabaseAdmin.from(t.table).update({ [t.column]: pub.publicUrl }).eq("id", t.id);
        if (upd.error) throw new Error(upd.error.message);

        shrunk += 1;
        savedBytes += original.length - out.length;
      } catch (e: any) {
        problems.push(e?.message || "failed");
      }
    }

    const next = offset + BATCH;
    return NextResponse.json({
      total: all.length,
      checked: Math.min(next, all.length),
      nextOffset: next < all.length ? next : null,
      shrunk,
      savedBytes,
      problems,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
