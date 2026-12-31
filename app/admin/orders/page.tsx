"use client";

import { useEffect, useMemo, useState } from "react";

type SelectedOpt = { group?: string; label?: string; price?: number };

type OrderItem = {
  id: string;
  title: string;
  qty: number;
  unit_price: number;
  selected_options: SelectedOpt[] | null;
  checked: boolean;
};

type Order = {
  id: string;
  order_number: string | null;
  created_at: string;
  full_name: string | null;
  phone: string;
  method: string;
  address: string | null;
  note: string | null;
  needed_date?: string | null;
  reference_media?: string | null;
  subtotal: number;
  delivery_fee?: number | null;
  total: number;
  status: string;
  order_items: OrderItem[];
};

const money = (n: any) => `₦${Number(n || 0).toLocaleString()}`;
const PICKUP_LABEL = "Pickup (Rumuevorlu)";
const STATUS_FLOW = ["new", "prepping", "ready", "completed"];

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  async function load() {
    setLoading(true);
    setErr(null);

    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      const text = await res.text();

      if (!res.ok) {
        console.error("ADMIN ORDERS API ERROR:", res.status, text);
        throw new Error(`API ${res.status}: ${text?.slice(0, 200) || "No response body"}`);
      }

      if (!text) throw new Error("API returned empty response (no JSON). Check server logs.");

      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(`API did not return JSON. First 200 chars: ${text.slice(0, 200)}`);
      }

      const list: any[] = Array.isArray(json) ? json : json?.orders ?? [];

      const normalized: Order[] = (list || []).map((o: any) => ({
        ...o,
        order_items: Array.isArray(o?.order_items) ? o.order_items : [],
      }));

      setOrders(normalized);
    } catch (e: any) {
      setErr(e?.message || "Failed to load orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(orderId: string, status: string) {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    try {
      const res = await fetch("/api/admin/orders/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      alert("Could not update status. Please refresh and try again.");
      load();
    }
  }

  async function toggleItemChecked(itemId: string, orderId: string, checked: boolean) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== orderId
          ? o
          : { ...o, order_items: o.order_items.map((it) => (it.id === itemId ? { ...it, checked } : it)) }
      )
    );
    try {
      const res = await fetch("/api/admin/orders/item-check", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, checked }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      // non-critical, just leave the optimistic UI as-is
    }
  }

  async function deleteOrder(orderId: string, label: string) {
    const sure = window.confirm(`Delete order ${label}? This can't be undone.`);
    if (!sure) return;

    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    } catch {
      alert("Could not delete this order. Please refresh and try again.");
      load();
    }
  }

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return (orders || []).filter((o) => {
      const name = String(o.full_name ?? "").toLowerCase();

      const matchQ =
        !query ||
        name.includes(query) ||
        String(o.phone ?? "").toLowerCase().includes(query) ||
        String(o.order_number ?? "").toLowerCase().includes(query) ||
        String(o.id ?? "").toLowerCase().includes(query);

      const matchStatus =
        statusFilter === "all" ? o.status !== "pending_payment" : o.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [orders, q, statusFilter]);

  // How many total orders exist for each phone number — lets you spot
  // repeat customers and jump straight to seeing all of their orders.
  const ordersPerPhone = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of orders) {
      const phone = String(o.phone ?? "").trim();
      if (!phone) continue;
      counts[phone] = (counts[phone] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  function printCuteSticker(order: Order) {
    const label = order.order_number ?? `MB-${order.id.slice(0, 7).toUpperCase()}`;
    const name = String(order.full_name ?? "Customer").trim();
    const phone = String(order.phone ?? "").trim() || "—";
    const method = String(order.method ?? "").trim() || "—";

    const addressRaw = String(order.address ?? "").trim();
    // ✅ fixed: PICKUP_LABEL already contains "Pickup (...)" — don't append " (Pickup)" again
    const address = method === "pickup" ? PICKUP_LABEL : addressRaw || "—";

    const itemsHtml = (order.order_items || [])
      .map((it) => {
        const opts = Array.isArray(it.selected_options) ? it.selected_options : [];
        const optsHtml = opts.length
          ? `<div class="item-opts">${opts
              .map((o) => escapeHtml(`${o.group ? o.group + ": " : ""}${o.label ?? ""}`))
              .join(" · ")}</div>`
          : "";
        return `<div class="item"><span>${it.qty}× ${escapeHtml(it.title)}</span>${optsHtml}</div>`;
      })
      .join("");

    function escapeHtml(s: string) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: 4in 5in; margin: 0; }
    body {
      width: 4in;
      height: 5in;
      margin: 0;
      font-family: Georgia, 'Times New Roman', serif;
      color: #2E3A55;
    }
    .sticker {
      width: 100%;
      height: 100%;
      box-sizing: border-box;
      padding: 0.2in 0.24in;
      border: 2px dashed #2E3A55;
      border-radius: 14px;
      display: flex;
      flex-direction: column;
    }
    .eyebrow {
      font-family: 'Courier New', monospace;
      font-size: 9px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #98C5F6;
      margin: 0 0 8px;
    }
    .to {
      font-family: 'Courier New', monospace;
      font-size: 10px;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #4495EF;
      margin: 0 0 2px;
    }
    .name {
      font-size: 22px;
      font-weight: bold;
      margin: 0 0 8px;
      line-height: 1.15;
    }
    .address {
      font-size: 14px;
      line-height: 1.4;
      margin: 0 0 3px;
    }
    .phone {
      font-family: 'Courier New', monospace;
      font-size: 13px;
      margin: 0 0 12px;
    }
    .items-label {
      font-family: 'Courier New', monospace;
      font-size: 9px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #98C5F6;
      border-top: 1px dashed #2E3A55;
      padding-top: 8px;
      margin-bottom: 6px;
    }
    .item {
      font-size: 13px;
      line-height: 1.4;
      margin-bottom: 4px;
    }
    .item-opts {
      font-size: 10.5px;
      color: #4495EF;
      padding-left: 12px;
      line-height: 1.3;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      font-family: 'Courier New', monospace;
      font-size: 10px;
      color: #3D4C70;
      border-top: 1px dashed #2E3A55;
      padding-top: 6px;
      margin-top: auto;
    }
  </style>
</head>
<body>
  <div class="sticker">
    <div class="eyebrow">Moridam Bakes</div>
    <div class="to">Delivering to</div>
    <div class="name">${name}</div>
    <div class="address">${address}</div>
    <div class="phone">${phone}</div>

    <div class="items-label">Order contents</div>
    ${itemsHtml || '<div class="item">—</div>'}

    <div class="footer">
      <span>${label}</span>
      <span>${formatDate(order.created_at)}</span>
    </div>
  </div>

  <script>
    window.onload = () => { window.print(); window.close(); }
  </script>
</body>
</html>`;

    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
  }

  const STATUS_LABEL: Record<string, string> = {
    pending_payment: "Awaiting Payment",
    new: "New",
    prepping: "Prepping",
    ready: "Ready",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  const STATUS_COLOR: Record<string, string> = {
    pending_payment: "bg-cocoa/10 text-cocoa/40",
    new: "bg-paprika/15 text-paprika-dark",
    prepping: "bg-butter text-crust",
    ready: "bg-stamp/15 text-stamp",
    completed: "bg-cocoa/10 text-cocoa/60",
    cancelled: "bg-cocoa/10 text-cocoa/40",
  };

  return (
    <div className="min-h-screen bg-paper text-cocoa font-body">
      <div className="px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-2">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
              Admin
            </p>
            <h1 className="text-3xl font-display font-semibold text-cocoa">Orders</h1>
            <p className="text-sm text-cocoa/60 mt-1">View orders, update status, and print delivery stickers.</p>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name / phone / order #"
                className="h-10 pl-3.5 pr-8 rounded-full border border-cocoa/20 bg-paper text-cocoa placeholder:text-cocoa/40 focus:outline-none focus:border-paprika"
              />
              {q && (
                <button
                  onClick={() => setQ("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cocoa/40 hover:text-paprika"
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3.5 rounded-full border border-cocoa/20 bg-paper text-cocoa focus:outline-none focus:border-paprika"
            >
              <option value="all">All</option>
              <option value="pending_payment">Awaiting Payment</option>
              <option value="new">New</option>
              <option value="prepping">Prepping</option>
              <option value="ready">Ready</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              onClick={load}
              className="h-10 px-5 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="text-cocoa/60">Loading orders…</div>
          ) : err ? (
            <div className="text-paprika-dark">
              {err}
              <div className="text-xs text-cocoa/50 mt-2">Open DevTools → Console to see more.</div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-cocoa/50">No orders found.</div>
          ) : (
            <div className="grid gap-4">
              {filtered.map((o) => {
                const label = o.order_number ?? `MB-${o.id.slice(0, 7).toUpperCase()}`;
                const nextStatus = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];

                return (
                  <div key={o.id} className="ticket-edge border border-cocoa/15 p-5">
                    <div className="flex flex-wrap justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-ticket text-cocoa">{label}</span>
                          <span className={`text-xs rounded-full px-2.5 py-1 font-medium ${STATUS_COLOR[o.status] ?? "bg-cocoa/10 text-cocoa/60"}`}>
                            {STATUS_LABEL[o.status] ?? o.status}
                          </span>
                          {o.needed_date && (
                            <span className="text-xs rounded-full px-2.5 py-1 font-medium bg-cocoa text-paper">
                              Needed {o.needed_date}
                            </span>
                          )}
                          {o.reference_media && (
                            <a
                              href={o.reference_media}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs rounded-full px-2.5 py-1 font-medium bg-paprika text-paper hover:bg-paprika-dark transition-colors"
                            >
                              📎 Reference
                            </a>
                          )}
                        </div>
                        <div className="text-sm mt-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="font-display font-semibold text-lg text-cocoa">{o.full_name ?? "Customer"}</div>
                            {ordersPerPhone[String(o.phone ?? "").trim()] > 1 && (
                              <button
                                onClick={() => setQ(o.phone)}
                                className="text-xs rounded-full px-2.5 py-1 bg-butter text-crust hover:bg-paprika hover:text-paper transition-colors"
                                title="See all orders from this customer"
                              >
                                {ordersPerPhone[String(o.phone ?? "").trim()]} orders from them
                              </button>
                            )}
                          </div>
                          <div className="text-cocoa/60">{o.phone}</div>
                        </div>
                        <div className="text-xs text-cocoa/60 mt-1 capitalize">
                          {o.method}
                          {o.address ? ` • ${o.address}` : ""}
                        </div>
                        <div className="text-xs text-cocoa/40 mt-1">{formatDate(o.created_at)}</div>
                      </div>

                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => printCuteSticker(o)}
                          className="h-9 px-4 rounded-full border border-cocoa/20 text-sm font-medium hover:border-paprika hover:text-paprika transition-colors"
                        >
                          Print Sticker
                        </button>
                        <div className="text-right">
                          <div className="font-ticket text-lg text-paprika-dark">{money(o.total)}</div>
                          {!!o.delivery_fee && o.delivery_fee > 0 && (
                            <div className="text-xs text-cocoa/50">
                              incl. {money(o.delivery_fee)} delivery
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-dashed border-cocoa/20 pt-4">
                      {o.order_items.length === 0 ? (
                        <p className="text-sm text-cocoa/50">No items found</p>
                      ) : (
                        o.order_items.map((it) => (
                          <label
                            key={it.id}
                            className="flex items-center justify-between text-sm py-1 gap-3 cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5 text-cocoa">
                              <input
                                type="checkbox"
                                checked={!!it.checked}
                                onChange={(e) => toggleItemChecked(it.id, o.id, e.target.checked)}
                                className="accent-paprika w-4 h-4"
                              />
                              <span className={it.checked ? "line-through text-cocoa/40" : ""}>
                                {it.qty}× {it.title}
                              </span>
                            </span>
                            <span className="font-ticket text-cocoa/80 shrink-0">{money(it.qty * it.unit_price)}</span>
                          </label>
                        ))
                      )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-cocoa/10 flex flex-wrap gap-2 items-center justify-between">
                      <div className="flex flex-wrap gap-2">
                        {nextStatus && (
                          <button
                            onClick={() => updateStatus(o.id, nextStatus)}
                            className="text-sm rounded-full px-4 py-1.5 bg-cocoa text-paper hover:bg-paprika transition-colors"
                          >
                            Mark as {STATUS_LABEL[nextStatus]}
                          </button>
                        )}
                        {o.status !== "cancelled" && o.status !== "completed" && (
                          <button
                            onClick={() => updateStatus(o.id, "cancelled")}
                            className="text-sm rounded-full px-4 py-1.5 border border-cocoa/20 text-cocoa/60 hover:border-paprika hover:text-paprika transition-colors"
                          >
                            Cancel order
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => deleteOrder(o.id, label)}
                        className="text-sm text-cocoa/40 hover:text-paprika-dark transition-colors"
                      >
                        Delete order
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
