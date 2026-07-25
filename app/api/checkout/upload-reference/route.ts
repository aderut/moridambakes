import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";

// Uses the same "cake-inquiries" bucket that already exists — no new bucket
// or storage policy needed. Uploads happen server-side with the service
// role key, so customers never need any storage permissions of their own.
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file || file.size === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // 20MB cap — generous enough for a screenshot or a short video clip.
    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: "File is too large (20MB max)." }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `checkout-references/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { data, error } = await supabaseAdmin.storage
      .from("cake-inquiries")
      .upload(path, bytes, { contentType: file.type || "application/octet-stream", upsert: false });

    if (error) {
      console.error("Checkout reference upload failed:", error.message);
      return NextResponse.json({ error: "Could not upload that file. Please try again." }, { status: 500 });
    }

    const { data: pub } = supabaseAdmin.storage.from("cake-inquiries").getPublicUrl(data.path);
    return NextResponse.json({ url: pub.publicUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Upload failed" }, { status: 500 });
  }
}
