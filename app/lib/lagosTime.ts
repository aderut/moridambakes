// Everything on the dashboard is grouped by Nigerian time (UTC+1, no
// daylight saving) so "this month" means the same thing you see on
// your own phone — not the server's clock.

const HOUR = 3_600_000;

const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12" for the current month in Nigeria */
export function currentLagosMonth(): string {
  const d = new Date(Date.now() + HOUR);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

/** Today's date in Nigeria as "2026-12-11" */
export function todayLagos(): string {
  return new Date(Date.now() + HOUR).toISOString().slice(0, 10);
}

export function parseMonth(raw: string | null): { y: number; m: number } {
  if (raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) {
    return { y: Number(raw.slice(0, 4)), m: Number(raw.slice(5, 7)) };
  }
  const cur = currentLagosMonth();
  return { y: Number(cur.slice(0, 4)), m: Number(cur.slice(5, 7)) };
}

/** Moment the given month starts, as a real timestamp (midnight Nigeria time). m can overflow (13 = next January). */
export function monthStartTs(y: number, m: number): Date {
  return new Date(Date.UTC(y, m - 1, 1) - HOUR);
}

/** "2026-12-01" style date string for the first day of a month (m may overflow) */
export function monthStartDate(y: number, m: number): string {
  return new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10);
}

/** "2026-12" key for a timestamp, in Nigerian time */
export function monthKeyOf(ts: string | Date): string {
  const d = new Date(new Date(ts).getTime() + HOUR);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export function monthKey(y: number, m: number): string {
  const d = new Date(Date.UTC(y, m - 1, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export const EXPENSE_CATEGORIES = [
  "Ingredients",
  "Packaging",
  "Delivery",
  "Gas & Utilities",
  "Equipment",
  "Marketing",
  "Other",
] as const;

/** Turns a raw Supabase error into something a non-developer can act on. */
export function friendlyDbError(error: any): string {
  const msg = String(error?.message ?? "");
  const code = String(error?.code ?? "");
  if (code === "42P01" || code === "PGRST205" || /does not exist|schema cache/i.test(msg)) {
    return "This feature needs a database update. Run the latest supabase/000_MASTER_SETUP.sql in your Supabase SQL Editor, then refresh.";
  }
  return msg || "Database error";
}
