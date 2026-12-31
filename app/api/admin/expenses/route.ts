import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";
import {
  EXPENSE_CATEGORIES,
  friendlyDbError,
  monthStartDate,
  parseMonth,
  todayLagos,
} from "@/app/lib/lagosTime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// (Login is enforced for every /api/admin/* route by middleware.ts)

export async function GET(req: NextRequest) {
  try {
    const { y, m } = parseMonth(req.nextUrl.searchParams.get("month"));

    const { data, error } = await supabaseAdmin
      .from("expenses")
      .select("id,item,category,amount,expense_date,note,created_at")
      .gte("expense_date", monthStartDate(y, m))
      .lt("expense_date", monthStartDate(y, m + 1))
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ error: friendlyDbError(error) }, { status: 500 });

    const expenses = (data ?? []).map((e: any) => ({ ...e, amount: Number(e.amount) }));
    const total = expenses.reduce((sum: number, e: any) => sum + e.amount, 0);

    return NextResponse.json({ expenses, total }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to load expenses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

    const item = String(body.item ?? "").trim().slice(0, 120);
    const amount = Number(body.amount);
    const note = String(body.note ?? "").trim().slice(0, 300);
    const rawCategory = String(body.category ?? "").trim();
    const category = (EXPENSE_CATEGORIES as readonly string[]).includes(rawCategory)
      ? rawCategory
      : "Other";
    const rawDate = String(body.expense_date ?? "").trim();
    const expense_date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayLagos();

    if (!item) return NextResponse.json({ error: "What did you buy? Item name is required." }, { status: 400 });
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Enter how much you spent (more than 0)." }, { status: 400 });
    }
    if (amount > 100_000_000) {
      return NextResponse.json({ error: "That amount looks too large — please check it." }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("expenses")
      .insert({ item, amount, category, expense_date, note: note || null })
      .select("id,item,category,amount,expense_date,note,created_at")
      .single();

    if (error) return NextResponse.json({ error: friendlyDbError(error) }, { status: 500 });

    return NextResponse.json({ ...data, amount: Number(data.amount) }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to save expense" }, { status: 500 });
  }
}
