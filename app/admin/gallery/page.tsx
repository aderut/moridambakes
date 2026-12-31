"use client";

import { compressImage } from "@/app/lib/compressImage";
import { useEffect, useState } from "react";
import { supabase } from "@/app/lib/supabaseClient";

type GalleryImage = {
  id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  created_at?: string;
};

/**
 * Uploads directly to the existing "menu_images" bucket (already public,
 * already has the right storage policies) under a gallery/ path — no new
 * bucket needed.
 */
async function uploadGalleryImage(originalFile: File) {
  // Shrink phone photos first so the site loads fast
  const file = await compressImage(originalFile);
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeName = `${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
  const path = `gallery/${safeName}`;

  const { data, error } = await supabase.storage
    .from("menu_images")
    .upload(path, file, {
      upsert: false,
      contentType: file.type || undefined,
      cacheControl: "31536000", // file names are unique, so browsers can keep these a year
    });

  if (error) throw error;

  const { data: pub } = supabase.storage.from("menu_images").getPublicUrl(data.path);
  return pub.publicUrl;
}

export default function AdminGalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [altText, setAltText] = useState("");

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/gallery", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to load gallery");
      setImages(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load gallery");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleUpload(file: File | null) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadGalleryImage(file);
      const res = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: url, alt_text: altText || "Cake by Moridam Bakes" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      setAltText("");
      await refresh();
    } catch (e: any) {
      setError(e?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this photo from the gallery?")) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Delete failed");
      setImages((prev) => prev.filter((img) => img.id !== id));
    } catch (e: any) {
      setError(e?.message || "Delete failed");
    }
  }

  return (
    <div className="bg-[var(--bg)] min-h-screen py-10 font-body overflow-x-hidden">
      <div className="px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
              Admin
            </p>
            <h1 className="text-3xl font-display font-semibold text-[var(--ink)]">Gallery</h1>
            <p className="mt-1 text-sm text-cocoa/50">
              Photos shown on the homepage Cake Gallery and the full /gallery page.
            </p>
          </div>

          <button
            onClick={refresh}
            className="h-10 px-4 rounded-full border border-[var(--line)] bg-paper font-medium hover:border-paprika hover:text-paprika transition-colors"
            type="button"
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="mt-4 bg-paprika/10 border border-paprika/30 rounded-lg p-4 text-sm text-paprika-dark">
            {error}
          </div>
        )}

        <div className="mt-8 ticket-edge border border-[var(--line)] p-5 max-w-xl">
          <div className="font-display font-semibold text-lg text-[var(--ink)]">
            Add a photo
          </div>

          <label className="mt-4 block text-sm font-medium text-[var(--ink)]">
            Caption (optional)
          </label>
          <input
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="e.g. Chocolate drip birthday cake"
            className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-[var(--line)] bg-paper outline-none focus:border-paprika"
          />

          <label className="mt-4 block text-sm font-medium text-[var(--ink)]">
            Photo
          </label>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => handleUpload(e.target.files?.[0] ?? null)}
            className="mt-1.5 w-full text-sm text-cocoa/70 file:mr-3 file:h-10 file:px-4 file:rounded-full file:border-0 file:bg-cocoa file:text-paper file:font-medium hover:file:bg-paprika file:cursor-pointer cursor-pointer"
          />
          {uploading && <p className="mt-2 text-xs text-cocoa/50">Uploading…</p>}
        </div>

        <div className="mt-8">
          <div className="font-display font-semibold text-lg text-[var(--ink)] mb-3">
            {images.length} photo{images.length === 1 ? "" : "s"} in the gallery
          </div>

          {images.length === 0 ? (
            <div className="text-sm text-cocoa/50">
              {loading ? "Loading…" : "No photos yet — add your first one above."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((img) => (
                <div key={img.id} className="ticket-edge border border-[var(--line)] p-2">
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-paper">
                    <img
                      src={img.image_url}
                      alt={img.alt_text || "Gallery photo"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-2 text-xs text-cocoa/60 truncate">
                    {img.alt_text || "Untitled"}
                  </div>
                  <button
                    onClick={() => handleDelete(img.id)}
                    type="button"
                    className="mt-2 w-full h-8 rounded-full border border-[var(--line)] bg-paper text-xs font-medium hover:border-paprika hover:text-paprika transition-colors"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
