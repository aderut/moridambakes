// Shrinks a photo in the browser BEFORE it is uploaded.
//
// A photo straight off a phone is often 3–8 MB and 4000px wide. Nobody
// sees that detail on a website, but every visitor pays for it in load
// time. This resizes to at most 1600px on the longest side and saves it
// as a JPEG — usually 150–400 KB — with no visible loss on screen.
//
// Anything that isn't a normal photo (video, GIF, SVG), anything already
// small, or anything the browser can't decode is returned untouched, so
// this can never block an upload.

async function loadBitmap(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as any);
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // fall through to the <img> route
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode failed"));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImage(file: File, maxSize = 1600, quality = 0.82): Promise<File> {
  try {
    if (typeof document === "undefined") return file;
    if (!file.type.startsWith("image/")) return file;
    if (/gif|svg/i.test(file.type)) return file;
    if (file.size < 250 * 1024) return file; // already small enough

    const { source, width, height, close } = await loadBitmap(file);
    if (!width || !height) return file;

    const scale = Math.min(1, maxSize / Math.max(width, height));
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    // JPEG has no transparency — paint white underneath so PNG cut-outs don't turn black
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    close?.();

    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) return file;

    // If it somehow got bigger and we didn't resize, keep the original
    if (scale === 1 && blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}
