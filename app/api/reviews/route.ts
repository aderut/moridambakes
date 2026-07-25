import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public: only ever returns approved reviews — pending/rejected stay hidden.
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("reviews")
      .select("id, name, rating, text, image, created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ reviews: data ?? [] }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const name = String(formData.get("name") ?? "").trim();
    const ratingRaw = String(formData.get("rating") ?? "").trim();
    const text = String(formData.get("text") ?? "").trim();
    const file = formData.get("image") as File | null;

    const rating = Number(ratingRaw);

    if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Please choose a rating from 1 to 5" }, { status: 400 });
    }
    if (!text) return NextResponse.json({ error: "Please write a short review" }, { status: 400 });

    let imageUrl: string | null = null;
    if (file && file.size > 0) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `reviews/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
      const bytes = new Uint8Array(await file.arrayBuffer());

      const { data, error } = await supabaseAdmin.storage
        .from("reviews")
        .upload(path, bytes, { contentType: file.type || "image/jpeg", upsert: false });

      if (error) {
        console.error("Review photo upload failed:", error.message);
      } else {
        const { data: pub } = supabaseAdmin.storage.from("reviews").getPublicUrl(data.path);
        imageUrl = pub.publicUrl;
      }
    }

    const { error: dbError } = await supabaseAdmin.from("reviews").insert({
      name,
      rating,
      text,
      image: imageUrl,
      status: "pending",
    });

    if (dbError) {
      console.error("Failed to save review:", dbError.message);
      return NextResponse.json({ error: "Could not save your review. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
