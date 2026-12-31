"use client";

import { useState } from "react";

// One-click: shrinks the big photos you uploaded before, so the site loads fast.
export default function OptimizeImages() {
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setMsg("Starting…");
    let offset: number | null = 0;
    let shrunk = 0;
    let saved = 0;
    let problems = 0;
    try {
      while (offset !== null) {
        const res: Response = await fetch("/api/admin/optimize-images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ offset }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) throw new Error(data?.error || "Something went wrong");
        shrunk += data.shrunk;
        saved += data.savedBytes;
        problems += data.problems?.length ?? 0;
        setMsg(`Checked ${data.checked} of ${data.total} pictures…`);
        offset = data.nextOffset;
      }
      const mb = (saved / 1024 / 1024).toFixed(1);
      setMsg(
        shrunk === 0
          ? "All your pictures are already small. ✓"
          : `Done ✓ Made ${shrunk} pictures lighter (saved ${mb} MB).${problems ? ` ${problems} could not be done.` : ""}`
      );
    } catch (e: any) {
      setMsg(e?.message || "Could not finish. Try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mb-6 border border-cocoa/15 bg-butter/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
      <div>
        <div className="font-display font-semibold text-cocoa">Speed up my pictures</div>
        <p className="text-sm text-cocoa/70">Shrinks the big photos already uploaded so the website loads faster. Safe to click anytime.</p>
        {msg && <p className="mt-1 text-sm text-cocoa">{msg}</p>}
      </div>
      <button
        type="button"
        onClick={run}
        disabled={running}
        className="shrink-0 h-11 px-6 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors disabled:opacity-60"
      >
        {running ? "Working…" : "Shrink pictures"}
      </button>
    </div>
  );
}
