"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StatsPanel from "./StatsPanel";
import OptimizeImages from "./OptimizeImages";

const money = (n: any) => `₦${Number(n || 0).toLocaleString()}`;

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function buildMonthlyData(
  orders: any[],
  getDate: (o: any) => Date | null,
  monthsBack: number,
  monthsForward: number
) {
  const now = new Date();
  const months: { key: string; label: string; revenue: number; count: number }[] = [];

  for (let i = -monthsBack; i <= monthsForward; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const label = i === 0 ? `${MONTH_LABELS[d.getMonth()]} (now)` : MONTH_LABELS[d.getMonth()];
    months.push({ key, label, revenue: 0, count: 0 });
  }

  const byKey = Object.fromEntries(months.map((m) => [m.key, m]));

  for (const o of orders) {
    const d = getDate(o);
    if (!d || isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (byKey[key]) {
      byKey[key].revenue += Number(o.total || 0);
      byKey[key].count += 1;
    }
  }

  return months;
}

function MonthlyChart({ data, emptyHint }: { data: ReturnType<typeof buildMonthlyData>; emptyHint: string }) {
  const maxRevenue = Math.max(...data.map((m) => m.revenue), 1);
  const hasAny = data.some((m) => m.count > 0);

  return (
    <div className="ticket-edge border border-cocoa/15 p-6">
      {!hasAny && <p className="text-sm text-cocoa/40 mb-4">{emptyHint}</p>}
      <div className="flex items-end justify-between gap-3 h-48">
        {data.map((m) => {
          const heightPct = Math.round((m.revenue / maxRevenue) * 100);
          return (
            <div key={m.key} className="flex-1 flex flex-col items-center justify-end h-full">
              <span className="font-ticket text-xs text-cocoa/60 mb-1.5">
                {m.revenue > 0 ? money(m.revenue) : ""}
              </span>
              <div
                className={`w-full rounded-t-md transition-all ${m.revenue > 0 ? "bg-paprika" : "bg-cocoa/10"}`}
                style={{ height: `${Math.max(heightPct, m.revenue > 0 ? 4 : 2)}%` }}
                title={`${m.label}: ${money(m.revenue)} across ${m.count} order${m.count === 1 ? "" : "s"}`}
              />
              <span className="mt-2 text-xs font-medium text-cocoa/70">{m.label}</span>
              <span className="text-[11px] text-cocoa/40">{m.count} order{m.count === 1 ? "" : "s"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState<"placed" | "needed">("placed");
  const [sendingDigest, setSendingDigest] = useState(false);
  const [digestMessage, setDigestMessage] = useState<string | null>(null);

  async function sendDigestNow() {
    setSendingDigest(true);
    setDigestMessage(null);
    try {
      const res = await fetch("/api/admin/send-weekly-digest", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to send");
      setDigestMessage(
        data.orderCount === 0
          ? "Sent — no upcoming orders scheduled right now."
          : `Sent! Covered ${data.orderCount} upcoming order${data.orderCount === 1 ? "" : "s"}.`
      );
    } catch (e: any) {
      setDigestMessage(e?.message || "Could not send digest.");
    } finally {
      setSendingDigest(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const [oRes, iRes, rRes] = await Promise.all([
          fetch("/api/admin/orders", { cache: "no-store" }),
          fetch("/api/admin/inquiries", { cache: "no-store" }),
          fetch("/api/admin/reviews", { cache: "no-store" }),
        ]);
        const oJson = await oRes.json().catch(() => ({}));
        const iJson = await iRes.json().catch(() => ({}));
        const rJson = await rRes.json().catch(() => ({}));

        const allOrders = Array.isArray(oJson) ? oJson : oJson?.orders ?? [];
        // "pending_payment" = someone opened the pay step but never paid.
        // Those are not real orders, so keep them out of every count here.
        setOrders(allOrders.filter((o: any) => o.status !== "pending_payment"));
        setInquiries(iJson?.inquiries ?? []);
        setReviews(rJson?.reviews ?? []);
      } catch {
        // leave arrays empty, cards will just show 0
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totalOrders = orders.length;
  const newOrders = orders.filter((o) => o.status === "new").length;
  const readyOrders = orders.filter((o) => o.status === "ready").length;
  const pendingInquiries = inquiries.filter((i) => i.status === "new").length;
  const pendingReviews = reviews.filter((r) => r.status === "pending").length;

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  // "Placed" — standard sales trend, last 6 months ending now
  const placedData = buildMonthlyData(
    orders.filter((o) => o.status !== "cancelled"),
    (o) => new Date(o.created_at),
    5,
    0
  );

  // "Needed" — upcoming workload, current month + next 5 months forward
  const neededData = buildMonthlyData(
    orders,
    (o) => (o.needed_date ? new Date(o.needed_date) : null),
    0,
    5
  );

  const STATUS_COLOR: Record<string, string> = {
    new: "bg-paprika/15 text-paprika-dark",
    prepping: "bg-butter text-crust",
    ready: "bg-stamp/15 text-stamp",
    completed: "bg-cocoa/10 text-cocoa/60",
    cancelled: "bg-cocoa/10 text-cocoa/40",
  };

  return (
    <div className="min-h-screen bg-paper text-cocoa px-4 sm:px-6 lg:px-10 py-10 font-body overflow-x-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-10">
        <div>
          <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">Overview</p>
          <h1 className="text-4xl font-display font-semibold text-cocoa">Dashboard</h1>
        </div>

        <div className="text-right">
          <button
            onClick={sendDigestNow}
            disabled={sendingDigest}
            className="h-11 px-6 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors disabled:opacity-60"
          >
            {sendingDigest ? "Sending…" : "Email me this week's orders"}
          </button>
          {digestMessage && <p className="mt-2 text-sm text-cocoa/60 max-w-[260px]">{digestMessage}</p>}
        </div>
      </div>

      <OptimizeImages />
      <StatsPanel />

      {loading ? (
        <p className="text-cocoa/40">Loading…</p>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Orders" value={totalOrders} href="/admin/orders" />
            <StatCard label="New Orders" value={newOrders} href="/admin/orders" />
            <StatCard label="Ready for Pickup/Delivery" value={readyOrders} href="/admin/orders" />
            <StatCard label="New Cake Inquiries" value={pendingInquiries} href="/admin/inquiries" />
          </div>

          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Reviews Awaiting Approval" value={pendingReviews} href="/admin/reviews" />
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-display font-semibold text-cocoa">
              {chartView === "placed" ? "Revenue by Month" : "Upcoming Orders by Month"}
            </h2>
            <div className="flex rounded-full border border-cocoa/20 overflow-hidden">
              <button
                onClick={() => setChartView("placed")}
                className={`px-4 py-1.5 text-sm font-medium transition-colors ${
                  chartView === "placed" ? "bg-cocoa text-paper" : "text-cocoa/60 hover:bg-butter/40"
                }`}
              >
                By order date
              </button>
              <button
                onClick={() => setChartView("needed")}
                className={`px-4 py-1.5 text-sm font-medium transition-colors ${
                  chartView === "needed" ? "bg-cocoa text-paper" : "text-cocoa/60 hover:bg-butter/40"
                }`}
              >
                By delivery date
              </button>
            </div>
          </div>
          <p className="text-sm text-cocoa/40 mt-1">
            {chartView === "placed"
              ? "When each order was placed and paid for — your actual sales trend."
              : "When each order is needed for pickup/delivery — what's coming up."}
          </p>
          <div className="mt-5">
            {chartView === "placed" ? (
              <MonthlyChart data={placedData} emptyHint="No orders placed yet." />
            ) : (
              <MonthlyChart data={neededData} emptyHint="No upcoming orders with a needed date set." />
            )}
          </div>

          <div className="mt-14 flex items-center justify-between">
            <h2 className="text-2xl font-display font-semibold text-cocoa">Recent Orders</h2>
            <Link href="/admin/orders" className="text-sm text-paprika-dark hover:text-paprika transition-colors">
              View All →
            </Link>
          </div>

          <div className="mt-5 ticket-edge border border-cocoa/15 divide-y divide-dashed divide-cocoa/20 overflow-hidden">
            {recentOrders.length === 0 ? (
              <div className="px-6 py-8 text-cocoa/40 text-sm">No orders yet.</div>
            ) : (
              recentOrders.map((o) => (
                <Link
                  key={o.id}
                  href="/admin/orders"
                  className="flex items-center justify-between px-6 py-4 hover:bg-butter/30 transition-colors"
                >
                  <div>
                    <div className="font-display font-semibold text-lg text-cocoa">{o.full_name ?? "Customer"}</div>
                    <div className="text-xs text-cocoa/50 font-ticket">
                      {o.order_number ?? o.id?.slice(0, 8)} · {o.method}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-ticket text-paprika-dark">{money(o.total)}</span>
                    <span className={`text-xs uppercase tracking-wide rounded-full px-3 py-1 font-medium ${STATUS_COLOR[o.status] ?? "bg-cocoa/10 text-cocoa/50"}`}>
                      {o.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="block ticket-edge border border-cocoa/15 border-t-4 border-t-paprika px-6 py-6 hover:bg-butter/30 transition-colors"
    >
      <div className="text-4xl font-display font-semibold text-paprika-dark">{value}</div>
      <div className="text-sm text-cocoa/60 mt-1">{label}</div>
    </Link>
  );
}
