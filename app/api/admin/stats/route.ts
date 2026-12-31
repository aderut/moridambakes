import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";
import {
  friendlyDbError,
  monthKey,
  monthKeyOf,
  monthStartDate,
  monthStartTs,
  parseMonth,
} from "@/app/lib/lagosTime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// (Login is enforced for every /api/admin/* route by middleware.ts)

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Supabase returns at most 1000 rows per request, so read in pages.
async function fetchAll(make: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: any }>) {
  const out: any[] = [];
  const size = 1000;
  for (let from = 0; from < 30000; from += size) {
    const { data, error } = await make(from, from + size - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < size) break;
  }
  return out;
}

// Same person ordering twice should count once, even if they typed their
// phone number slightly differently (0814... vs +234814...).
function customerKey(o: any): string {
  const digits = String(o.phone ?? "").replace(/\D/g, "");
  if (digits.length >= 10) return `p:${digits.slice(-10)}`;
  const email = String(o.email ?? "").trim().toLowerCase();
  if (email) return `e:${email}`;
  return `n:${String(o.full_name ?? "").trim().toLowerCase()}`;
}

export async function GET(req: NextRequest) {
  const warnings: string[] = [];

  try {
    const { y, m } = parseMonth(req.nextUrl.searchParams.get("month"));
    const selectedKey = monthKey(y, m);

    const start = monthStartTs(y, m);
    const end = monthStartTs(y, m + 1);
    const windowStart = monthStartTs(y, m - 5); // 6 months ending with the selected one

    // ---------- ORDERS ----------
    const orders = await fetchAll((from, to) =>
      supabaseAdmin
        .from("orders")
        .select("id,total,delivery_fee,status,phone,email,full_name,created_at")
        .gte("created_at", windowStart.toISOString())
        .lt("created_at", end.toISOString())
        .order("created_at", { ascending: true })
        .range(from, to)
    );

    // A paid order is anything that got past payment and wasn't cancelled.
    // "pending_payment" = customer reached the pay step but never finished.
    const isPaid = (o: any) => o.status !== "pending_payment" && o.status !== "cancelled";

    // ---------- EXPENSES ----------
    let expenses: any[] = [];
    try {
      expenses = await fetchAll((from, to) =>
        supabaseAdmin
          .from("expenses")
          .select("amount,category,expense_date")
          .gte("expense_date", monthStartDate(y, m - 5))
          .lt("expense_date", monthStartDate(y, m + 1))
          .order("expense_date", { ascending: true })
          .range(from, to)
      );
    } catch (e: any) {
      warnings.push(`Expenses: ${friendlyDbError(e)}`);
    }

    // ---------- VISITORS ----------
    let visitors: { unique: number; pageViews: number; checkoutPage: number } | null = null;
    {
      const { data, error } = await supabaseAdmin.rpc("visitor_stats", {
        start_ts: start.toISOString(),
        end_ts: end.toISOString(),
      });
      if (error) {
        warnings.push(`Website visitors: ${friendlyDbError(error)}`);
      } else {
        const row = Array.isArray(data) ? data[0] : data;
        visitors = {
          unique: Number(row?.unique_visitors ?? 0),
          pageViews: Number(row?.page_views ?? 0),
          checkoutPage: Number(row?.checkout_visitors ?? 0),
        };
      }
    }

    // ---------- THIS MONTH ----------
    const monthOrders = orders.filter((o) => monthKeyOf(o.created_at) === selectedKey);
    const paidOrders = monthOrders.filter(isPaid);

    const revenue = paidOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const deliveryFees = paidOrders.reduce((s, o) => s + Number(o.delivery_fee || 0), 0);
    const customers = new Set(paidOrders.map(customerKey)).size;

    const monthExpenses = expenses.filter((e) => String(e.expense_date).slice(0, 7) === selectedKey);
    const expensesTotal = monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const expensesByCategory: Record<string, number> = {};
    for (const e of monthExpenses) {
      const c = e.category || "Other";
      expensesByCategory[c] = (expensesByCategory[c] || 0) + Number(e.amount || 0);
    }

    // ---------- 6-MONTH TREND ----------
    const trend: { key: string; label: string; revenue: number; expenses: number; profit: number; orders: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const key = monthKey(y, m - i);
      const monthIdx = Number(key.slice(5, 7)) - 1;
      const rev = orders.filter((o) => isPaid(o) && monthKeyOf(o.created_at) === key);
      const exp = expenses.filter((e) => String(e.expense_date).slice(0, 7) === key);
      const revenueSum = rev.reduce((s, o) => s + Number(o.total || 0), 0);
      const expenseSum = exp.reduce((s, e) => s + Number(e.amount || 0), 0);
      trend.push({
        key,
        label: MONTH_LABELS[monthIdx],
        revenue: revenueSum,
        expenses: expenseSum,
        profit: revenueSum - expenseSum,
        orders: rev.length,
      });
    }

    return NextResponse.json(
      {
        month: selectedKey,
        revenue,
        deliveryFees,
        paidOrders: paidOrders.length,
        avgOrder: paidOrders.length ? Math.round(revenue / paidOrders.length) : 0,
        customers,
        cancelledOrders: monthOrders.filter((o) => o.status === "cancelled").length,
        paymentsStarted: monthOrders.length,
        abandonedCheckouts: monthOrders.filter((o) => o.status === "pending_payment").length,
        expensesTotal,
        expensesByCategory,
        profit: revenue - expensesTotal,
        visitors,
        trend,
        warnings,
      },
      { status: 200 }
    );
  } catch (e: any) {
    console.error("ADMIN STATS ERROR:", e);
    return NextResponse.json({ error: friendlyDbError(e) || "Failed to load stats" }, { status: 500 });
  }
}
