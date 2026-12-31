"use client";

import { useEffect, useState } from "react";

const money = (n: any) => `₦${Math.round(Number(n || 0)).toLocaleString()}`;

const CATEGORIES = ["Ingredients", "Packaging", "Delivery", "Gas & Utilities", "Equipment", "Marketing", "Other"];

const SUGGESTIONS = [
  "Flour",
  "Sugar",
  "Eggs",
  "Butter",
  "Margarine",
  "Milk",
  "Vanilla flavour",
  "Baking powder",
  "Cream / Icing",
  "Food colouring",
  "Cake boxes",
  "Small chops boxes",
  "Cooking gas",
  "Delivery (Bolt)",
];

type Expense = {
  id: string;
  item: string;
  category: string;
  amount: number;
  expense_date: string;
  note: string | null;
};

function todayLagos() {
  return new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);
}

function monthTitle(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function prettyDate(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default function AdminExpensesPage() {
  const [month, setMonth] = useState(todayLagos().slice(0, 7));
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [revenue, setRevenue] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Ingredients");
  const [date, setDate] = useState(todayLagos());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [eRes, sRes] = await Promise.all([
        fetch(`/api/admin/expenses?month=${month}`, { cache: "no-store" }),
        fetch(`/api/admin/stats?month=${month}`, { cache: "no-store" }),
      ]);
      const eJson = await eRes.json().catch(() => ({}));
      if (!eRes.ok) throw new Error(eJson?.error || "Could not load expenses");
      setExpenses(eJson.expenses ?? []);
      setTotal(Number(eJson.total ?? 0));

      const sJson = await sRes.json().catch(() => ({}));
      setRevenue(sRes.ok ? Number(sJson.revenue ?? 0) : null);
    } catch (e: any) {
      setError(e?.message || "Could not load expenses");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!item.trim()) return setError("What did you buy? Please type the item.");
    if (!Number(amount) || Number(amount) <= 0) return setError("Enter how much you spent.");

    setSaving(true);
    try {
      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, amount: Number(amount), category, expense_date: date, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save");

      setItem("");
      setAmount("");
      setNote("");

      // If she logged something for a different month, jump there so it's visible
      const savedMonth = String(date).slice(0, 7);
      if (savedMonth !== month) setMonth(savedMonth);
      else await load();
    } catch (err: any) {
      setError(err?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function remove(exp: Expense) {
    if (!confirm(`Delete "${exp.item}" (${money(exp.amount)})?`)) return;
    setDeletingId(exp.id);
    try {
      const res = await fetch(`/api/admin/expenses/${exp.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not delete");
      await load();
    } catch (err: any) {
      setError(err?.message || "Could not delete");
    } finally {
      setDeletingId(null);
    }
  }

  const byCategory = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category || "Other"] = (acc[e.category || "Other"] || 0) + e.amount;
    return acc;
  }, {});

  const profit = revenue === null ? null : revenue - total;

  return (
    <div className="min-h-screen bg-paper text-cocoa px-4 sm:px-6 lg:px-10 py-10 font-body overflow-x-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">Money</p>
          <h1 className="text-4xl font-display font-semibold text-cocoa">Expenses</h1>
          <p className="text-sm text-cocoa/60 mt-1">
            Write down everything you buy — flour, eggs, boxes, gas — to see your real profit.
          </p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="h-10 rounded-full border border-cocoa/20 bg-paper px-4 text-sm outline-none focus:ring-2 focus:ring-paprika/40"
          aria-label="Choose month"
        />
      </div>

      {/* Summary */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Summary label={`Revenue · ${monthTitle(month)}`} value={revenue === null ? "—" : money(revenue)} />
        <Summary label="Expenses" value={money(total)} />
        <Summary
          label={profit !== null && profit < 0 ? "Loss" : "Profit"}
          value={profit === null ? "—" : money(Math.abs(profit))}
          tone={profit === null ? undefined : profit >= 0 ? "good" : "bad"}
        />
      </div>

      {/* Add form */}
      <form onSubmit={addExpense} className="mt-8 ticket-edge border border-cocoa/15 p-5 sm:p-6">
        <h2 className="font-display font-semibold text-xl text-cocoa">Add an expense</h2>

        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block">
            <span className="text-xs text-cocoa/60">What did you buy?</span>
            <input
              list="expense-suggestions"
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder="e.g. Flour (2 bags)"
              className="mt-1 w-full h-11 rounded-xl border border-cocoa/20 bg-paper px-3 outline-none focus:ring-2 focus:ring-paprika/40"
            />
            <datalist id="expense-suggestions">
              {SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>

          <label className="block">
            <span className="text-xs text-cocoa/60">Total spent (₦)</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 45000"
              className="mt-1 w-full h-11 rounded-xl border border-cocoa/20 bg-paper px-3 outline-none focus:ring-2 focus:ring-paprika/40"
            />
          </label>

          <label className="block">
            <span className="text-xs text-cocoa/60">Type</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full h-11 rounded-xl border border-cocoa/20 bg-paper px-3 outline-none focus:ring-2 focus:ring-paprika/40"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs text-cocoa/60">Date</span>
            <input
              type="date"
              value={date}
              max={todayLagos()}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full h-11 rounded-xl border border-cocoa/20 bg-paper px-3 outline-none focus:ring-2 focus:ring-paprika/40"
            />
          </label>
        </div>

        <label className="block mt-3">
          <span className="text-xs text-cocoa/60">Note (optional)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. bought from Mile 3 market, 10kg"
            className="mt-1 w-full h-11 rounded-xl border border-cocoa/20 bg-paper px-3 outline-none focus:ring-2 focus:ring-paprika/40"
          />
        </label>

        {error && <p className="mt-3 text-sm text-paprika-dark">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="mt-4 h-11 px-7 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors disabled:opacity-60"
        >
          {saving ? "Saving…" : "Add expense"}
        </button>
        <p className="mt-3 text-xs text-cocoa/40">
          Tip: add what you pay Bolt for deliveries as an expense too — delivery fees customers pay are counted in your revenue.
        </p>
      </form>

      {/* Category breakdown */}
      {Object.keys(byCategory).length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {Object.entries(byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([c, v]) => (
              <span key={c} className="rounded-full bg-butter/60 px-3 py-1.5 text-xs text-cocoa/80">
                {c}: <strong>{money(v)}</strong>
              </span>
            ))}
        </div>
      )}

      {/* List */}
      <h2 className="mt-8 text-2xl font-display font-semibold text-cocoa">{monthTitle(month)}</h2>
      <div className="mt-4 ticket-edge border border-cocoa/15 divide-y divide-dashed divide-cocoa/20 overflow-hidden">
        {loading ? (
          <div className="px-6 py-8 text-cocoa/40 text-sm">Loading…</div>
        ) : expenses.length === 0 ? (
          <div className="px-6 py-8 text-cocoa/40 text-sm">No expenses recorded for this month yet.</div>
        ) : (
          expenses.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4">
              <div className="min-w-0">
                <div className="font-display font-semibold text-cocoa break-words">{e.item}</div>
                <div className="text-xs text-cocoa/50 font-ticket">
                  {prettyDate(e.expense_date)} · {e.category}
                  {e.note ? ` · ${e.note}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-ticket text-paprika-dark">{money(e.amount)}</span>
                <button
                  onClick={() => remove(e)}
                  disabled={deletingId === e.id}
                  className="text-xs text-cocoa/50 hover:text-paprika-dark disabled:opacity-50"
                >
                  {deletingId === e.id ? "…" : "Delete"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Summary({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-stamp" : "text-paprika-dark";
  return (
    <div className="ticket-edge border border-cocoa/15 border-t-4 border-t-paprika px-6 py-5">
      <div className={`text-3xl font-display font-semibold ${color}`}>{value}</div>
      <div className="text-sm text-cocoa/60 mt-1">{label}</div>
    </div>
  );
}
