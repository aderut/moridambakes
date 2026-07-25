"use client";

import { useEffect, useMemo, useState } from "react";

type Inquiry = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  cake_type: string;
  tiers: string | null;
  event_date: string | null;
  details: string;
  reference_image: string | null;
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

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  quoted: "Quoted",
  confirmed: "Confirmed",
  declined: "Declined",
};

const STATUS_COLOR: Record<string, string> = {
  new: "bg-paprika/15 text-paprika-dark",
  quoted: "bg-butter text-crust",
  confirmed: "bg-stamp/15 text-stamp",
  declined: "bg-cocoa/10 text-cocoa/60",
};

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/inquiries", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to load inquiries");
      setInquiries(data.inquiries ?? []);
    } catch (e: any) {
      setErr(e?.message || "Failed to load inquiries");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: string) {
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    await fetch("/api/admin/inquiries/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
  }

  const filtered = useMemo(
    () => (statusFilter === "all" ? inquiries : inquiries.filter((i) => i.status === statusFilter)),
    [inquiries, statusFilter]
  );

  return (
    <div className="min-h-screen bg-paper text-cocoa font-body">
      <div className="px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
              Admin
            </p>
            <h1 className="text-3xl font-display font-semibold text-cocoa">Cake Inquiries</h1>
            <p className="text-sm text-cocoa/60 mt-1">
              Custom cake requests from your website — also sent to your email and WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3.5 rounded-full border border-cocoa/20 bg-paper text-cocoa focus:outline-none focus:border-paprika"
            >
              <option value="all">All</option>
              <option value="new">New</option>
              <option value="quoted">Quoted</option>
              <option value="confirmed">Confirmed</option>
              <option value="declined">Declined</option>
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
          <div className="text-cocoa/60">Loading inquiries…</div>
        ) : err ? (
          <div className="text-paprika-dark">{err}</div>
        ) : filtered.length === 0 ? (
          <div className="text-cocoa/50">No inquiries found.</div>
        ) : (
          <div className="grid gap-4">
            {filtered.map((i) => (
              <div key={i.id} className="ticket-edge border border-cocoa/15 p-5">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-display font-semibold text-lg text-cocoa">
                        {i.full_name}
                      </span>
                      <span className={`text-xs rounded-full px-2.5 py-1 font-medium ${STATUS_COLOR[i.status] ?? "bg-cocoa/10 text-cocoa/60"}`}>
                        {STATUS_LABEL[i.status] ?? i.status}
                      </span>
                    </div>
                    <div className="text-sm text-cocoa/60 mt-1">
                      {i.phone}{i.email ? ` · ${i.email}` : ""}
                    </div>
                    <div className="text-xs text-cocoa/50 mt-1">{formatDate(i.created_at)}</div>
                  </div>

                  <div className="flex gap-2 flex-wrap items-start">
                    <a
                      href={waLinkFor(i)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm rounded-full px-4 py-1.5 bg-stamp text-paper hover:opacity-90 transition-opacity"
                    >
                      WhatsApp
                    </a>
                    {i.status !== "quoted" && (
                      <ActionButton onClick={() => updateStatus(i.id, "quoted")}>Mark quoted</ActionButton>
                    )}
                    {i.status !== "confirmed" && (
                      <ActionButton onClick={() => updateStatus(i.id, "confirmed")}>Mark confirmed</ActionButton>
                    )}
                    {i.status !== "declined" && (
                      <ActionButton variant="ghost" onClick={() => updateStatus(i.id, "declined")}>Decline</ActionButton>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-dashed border-cocoa/20 grid sm:grid-cols-[1fr_auto] gap-4">
                  <div>
                    <div className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
                      {i.cake_type}{i.tiers ? ` · ${i.tiers}` : ""}{i.event_date ? ` · ${i.event_date}` : ""}
                    </div>
                    <p className="text-sm text-cocoa/80">{i.details}</p>
                  </div>

                  {i.reference_image && (
                    <img
                      src={i.reference_image}
                      alt="Reference"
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

function waLinkFor(inquiry: Inquiry) {
  const digits = inquiry.phone.replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0") ? "234" + digits.slice(1) : digits;
  const text = encodeURIComponent(
    `Hi ${inquiry.full_name.split(" ")[0]}, thanks for your ${inquiry.cake_type.toLowerCase()} cake inquiry with Moridam Bakes! `
  );
  return `https://wa.me/${normalized}?text=${text}`;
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
