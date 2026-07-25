"use client";

import { useEffect, useMemo, useState } from "react";

type Review = {
  id: string;
  name: string;
  rating: number;
  text: string;
  image: string | null;
  status: string;
  created_at: string;
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-paprika/15 text-paprika-dark",
  approved: "bg-stamp/15 text-stamp",
  rejected: "bg-cocoa/10 text-cocoa/60",
};

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState("pending");

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/reviews", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to load reviews");
      setReviews(data.reviews ?? []);
    } catch (e: any) {
      setErr(e?.message || "Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: string) {
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    await fetch("/api/admin/reviews/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
  }

  const filtered = useMemo(
    () => (filter === "all" ? reviews : reviews.filter((r) => r.status === filter)),
    [reviews, filter]
  );

  return (
    <div className="min-h-screen bg-paper text-cocoa font-body">
      <div className="px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
              Admin
            </p>
            <h1 className="text-3xl font-display font-semibold text-cocoa">Reviews</h1>
            <p className="text-sm text-cocoa/60 mt-1">
              Approve reviews before they show up on your homepage.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-10 px-3.5 rounded-full border border-cocoa/20 bg-paper text-cocoa focus:outline-none focus:border-paprika"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All</option>
            </select>
            <button
              onClick={load}
              className="h-10 px-5 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-cocoa/60">Loading reviews…</div>
        ) : err ? (
          <div className="text-paprika-dark">{err}</div>
        ) : filtered.length === 0 ? (
          <div className="text-cocoa/50">No reviews in this view.</div>
        ) : (
          <div className="grid gap-4">
            {filtered.map((r) => (
              <div key={r.id} className="ticket-edge border border-cocoa/15 p-5">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-display font-semibold text-lg text-cocoa">{r.name}</span>
                      <span className={`text-xs rounded-full px-2.5 py-1 font-medium ${STATUS_COLOR[r.status] ?? "bg-cocoa/10 text-cocoa/60"}`}>
                        {r.status}
                      </span>
                    </div>
                    <div className="text-paprika mt-1">
                      {"★".repeat(r.rating)}
                      <span className="text-cocoa/20">{"★".repeat(5 - r.rating)}</span>
                    </div>
                    <div className="text-xs text-cocoa/50 mt-1">{formatDate(r.created_at)}</div>
                  </div>

                  <div className="flex gap-2 flex-wrap items-start">
                    {r.status !== "approved" && (
                      <ActionButton onClick={() => updateStatus(r.id, "approved")}>Approve</ActionButton>
                    )}
                    {r.status !== "rejected" && (
                      <ActionButton variant="ghost" onClick={() => updateStatus(r.id, "rejected")}>Reject</ActionButton>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-dashed border-cocoa/20 grid sm:grid-cols-[1fr_auto] gap-4">
                  <p className="text-sm text-cocoa/80">{r.text}</p>
                  {r.image && (
                    <img
                      src={r.image}
                      alt={`Photo from ${r.name}`}
                      className="h-24 w-24 rounded-lg object-cover border border-cocoa/15 shrink-0"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  variant = "solid",
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant?: "solid" | "ghost";
}) {
  return (
    <button
      onClick={onClick}
      className={`text-sm rounded-full px-4 py-1.5 transition-colors ${
        variant === "solid"
          ? "bg-cocoa text-paper hover:bg-paprika"
          : "border border-cocoa/20 text-cocoa/60 hover:border-paprika hover:text-paprika"
      }`}
    >
      {children}
    </button>
  );
}
