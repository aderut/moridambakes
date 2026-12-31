"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const money = (n: any) => `₦${Math.round(Number(n || 0)).toLocaleString()}`;

function currentMonth() {
  return new Date(Date.now() + 3_600_000).toISOString().slice(0, 7);
}

function monthTitle(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

type Stats = {
  month: string;
  revenue: number;
  deliveryFees: number;
  paidOrders: number;
  avgOrder: number;
  customers: number;
  cancelledOrders: number;
  paymentsStarted: number;
  abandonedCheckouts: number;
  expensesTotal: number;
  profit: number;
  visitors: { unique: number; pageViews: number; checkoutPage: number } | null;
  trend: { key: string; label: string; revenue: number; expenses: number; profit: number; orders: number }[];
  warnings: string[];
};

export default function StatsPanel() {
  const [month, setMonth] = useState(currentMonth());
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await fetch(`/api/admin/stats?month=${month}`, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "Could not load stats");
        if (alive) setStats(data as Stats);
      } catch (e: any) {
        if (alive) setError(e?.message || "Could not load stats");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [month]);

  const isProfit = (stats?.profit ?? 0) >= 0;

  return (
    <section className="mb-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-display font-semibold text-cocoa">
          Business Overview <span className="text-cocoa/40 text-lg">· {monthTitle(month)}</span>
        </h2>
        <input
          type="month"
          value={month}
          max={currentMonth()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="h-10 rounded-full border border-cocoa/20 bg-paper px-4 text-sm outline-none focus:ring-2 focus:ring-paprika/40"
          aria-label="Choose month"
        />
      </div>

      {error && <p className="mt-4 text-sm text-paprika-dark">{error}</p>}

      {stats?.warnings?.length ? (
        <div className="mt-4 rounded-lg border border-butter bg-butter/40 px-4 py-3 text-sm text-cocoa/80 space-y-1">
          {stats.warnings.map((w, i) => (
            <p key={i}>⚠️ {w}</p>
          ))}
        </div>
      ) : null}

      {loading && !stats ? (
        <p className="mt-6 text-cocoa/40">Loading…</p>
      ) : stats ? (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          {/* ---- MONEY ---- */}
          <div className="mt-6 grid sm:grid-cols-3 gap-4">
            <Card label="Revenue (money in)" value={money(stats.revenue)} sub={`includes ${money(stats.deliveryFees)} delivery fees`} />
            <Card label="Expenses (money out)" value={money(stats.expensesTotal)} sub="Add yours on the Expenses page" href="/admin/expenses" />
            <Card
              label={isProfit ? "Profit" : "Loss"}
              value={money(Math.abs(stats.profit))}
              sub="Revenue minus expenses"
              tone={isProfit ? "good" : "bad"}
            />
          </div>

          {/* ---- ORDERS & CUSTOMERS ---- */}
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card label="Paid orders" value={String(stats.paidOrders)} small />
            <Card label="Customers who ordered" value={String(stats.customers)} small />
            <Card label="Average order" value={money(stats.avgOrder)} small />
            <Card label="Cancelled orders" value={String(stats.cancelledOrders)} small />
          </div>

          {/* ---- WEBSITE ---- */}
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card label="Website visitors" value={stats.visitors ? String(stats.visitors.unique) : "—"} small />
            <Card label="Pages viewed" value={stats.visitors ? String(stats.visitors.pageViews) : "—"} small />
          </div>

          {/* ---- FUNNEL ---- */}
          <Funnel stats={stats} />

          {/* ---- TREND ---- */}
          <TrendChart trend={stats.trend} />
        </div>
      ) : null}
    </section>
  );
}

function Card({
  label,
  value,
  sub,
  href,
  small,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  href?: string;
  small?: boolean;
  tone?: "good" | "bad";
}) {
  const color = tone === "good" ? "text-stamp" : tone === "bad" ? "text-paprika-dark" : "text-paprika-dark";
  const body = (
    <>
      <div className={`${small ? "text-3xl" : "text-4xl"} font-display font-semibold ${color}`}>{value}</div>
      <div className="text-sm text-cocoa/60 mt-1">{label}</div>
      {sub && <div className="text-xs text-cocoa/40 mt-1">{sub}</div>}
    </>
  );
  const cls =
    "block ticket-edge border border-cocoa/15 border-t-4 border-t-paprika px-6 py-5" +
    (href ? " hover:bg-butter/30 transition-colors" : "");
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Funnel({ stats }: { stats: Stats }) {
  const v = stats.visitors;
  const steps = [
    ...(v ? [{ label: "Visited the website", value: v.unique }] : []),
    ...(v ? [{ label: "Opened the checkout page", value: v.checkoutPage }] : []),
    { label: "Started payment", value: stats.paymentsStarted },
    { label: "Paid (confirmed orders)", value: stats.paidOrders },
  ];
  const max = Math.max(...steps.map((s) => s.value), 1);

  const neverStarted = v ? Math.max(0, v.checkoutPage - stats.paymentsStarted) : 0;

  return (
    <div className="mt-8">
      <h3 className="text-xl font-display font-semibold text-cocoa">From visit to order</h3>
      <p className="text-sm text-cocoa/40 mt-1">How many people made it through each step this month.</p>

      <div className="mt-4 ticket-edge border border-cocoa/15 p-6 space-y-4">
        {steps.map((s) => (
          <div key={s.label}>
            <div className="flex justify-between text-sm">
              <span className="text-cocoa/70">{s.label}</span>
              <span className="font-ticket text-cocoa">{s.value}</span>
            </div>
            <div className="mt-1.5 h-3 rounded-full bg-cocoa/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-paprika transition-all"
                style={{ width: `${Math.max((s.value / max) * 100, s.value > 0 ? 2 : 0)}%` }}
              />
            </div>
          </div>
        ))}

        <div className="pt-3 border-t border-dashed border-cocoa/20 text-sm text-cocoa/70 space-y-1">
          <p>
            <strong className="text-paprika-dark">{stats.abandonedCheckouts}</strong> started payment but didn&apos;t finish.
          </p>
          {v && neverStarted > 0 && (
            <p>
              About <strong className="text-paprika-dark">{neverStarted}</strong> opened checkout but never started payment.
            </p>
          )}
          {!v && <p className="text-cocoa/40">Visitor steps appear once the database update is run.</p>}
        </div>
      </div>
    </div>
  );
}

function TrendChart({ trend }: { trend: Stats["trend"] }) {
  const max = Math.max(...trend.flatMap((t) => [t.revenue, t.expenses]), 1);

  return (
    <div className="mt-8">
      <h3 className="text-xl font-display font-semibold text-cocoa">Last 6 months</h3>
      <div className="mt-4 ticket-edge border border-cocoa/15 p-6">
        <div className="flex gap-4 text-xs text-cocoa/60 mb-4">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-paprika" /> Revenue
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-cocoa/40" /> Expenses
          </span>
        </div>

        <div className="flex items-end justify-between gap-2 sm:gap-4 h-44">
          {trend.map((t) => (
            <div key={t.key} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
              <div className="flex items-end gap-1 w-full h-full justify-center">
                <div
                  className="w-1/2 max-w-[28px] rounded-t-md bg-paprika"
                  style={{ height: `${Math.max((t.revenue / max) * 100, t.revenue > 0 ? 3 : 1)}%` }}
                  title={`${t.label} revenue: ${money(t.revenue)}`}
                />
                <div
                  className="w-1/2 max-w-[28px] rounded-t-md bg-cocoa/40"
                  style={{ height: `${Math.max((t.expenses / max) * 100, t.expenses > 0 ? 3 : 1)}%` }}
                  title={`${t.label} expenses: ${money(t.expenses)}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-2 flex justify-between gap-2 sm:gap-4">
          {trend.map((t) => (
            <div key={t.key} className="flex-1 text-center min-w-0">
              <div className="text-xs font-medium text-cocoa/70">{t.label}</div>
              <div className={`text-[11px] font-ticket truncate ${t.profit >= 0 ? "text-stamp" : "text-paprika-dark"}`}>
                {t.profit >= 0 ? "+" : "−"}
                {money(Math.abs(t.profit))}
              </div>
              <div className="text-[11px] text-cocoa/40">{t.orders} order{t.orders === 1 ? "" : "s"}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-cocoa/40">Green/red under each month is profit or loss.</p>
      </div>
    </div>
  );
}
