import { Resend } from "resend";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

const resend = new Resend(process.env.RESEND_API_KEY);

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function money(n: any) {
  return `₦${Number(n || 0).toLocaleString()}`;
}

function startOfWeek(d: Date) {
  // Monday as the start of the week
  const date = new Date(d);
  const day = date.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDateLabel(d: Date) {
  return d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "short" });
}

function formatWeekRangeLabel(weekStart: Date) {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const startLabel = weekStart.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
  const endLabel = weekEnd.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
  return `${startLabel} – ${endLabel}`;
}

export async function sendWeeklyDigest() {
  const to = process.env.ORDERS_NOTIFY_EMAIL;
  if (!to) throw new Error("ORDERS_NOTIFY_EMAIL is not set");
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStr = todayStart.toISOString().split("T")[0];

  const { data: orders, error } = await supabaseAdmin
    .from("orders")
    .select("*, order_items(*)")
    .gte("needed_date", todayStr)
    .not("status", "eq", "cancelled")
    .order("needed_date", { ascending: true });

  if (error) throw new Error(error.message);

  const upcoming = (orders || []).filter((o: any) => o.needed_date);

  if (upcoming.length === 0) {
    await resend.emails.send({
      from: "Moridam Bakes <onboarding@resend.dev>",
      to,
      subject: "Your weekly order digest — nothing scheduled",
      text: "No upcoming orders with a needed date are scheduled right now.",
    });
    return { ok: true, orderCount: 0 };
  }

  // Group by week, then by day within that week
  const weeks = new Map<string, Map<string, any[]>>();

  for (const o of upcoming) {
    const needed = new Date(o.needed_date + "T00:00:00");
    const weekStart = startOfWeek(needed);
    const weekKey = weekStart.toISOString().split("T")[0];
    const dayKey = o.needed_date;

    if (!weeks.has(weekKey)) weeks.set(weekKey, new Map());
    const daysMap = weeks.get(weekKey)!;
    if (!daysMap.has(dayKey)) daysMap.set(dayKey, []);
    daysMap.get(dayKey)!.push(o);
  }

  const sortedWeekKeys = Array.from(weeks.keys()).sort();
  const thisWeekStart = startOfWeek(todayStart);

  let textBody = `Hi! Here's what's coming up, organized by week and day.\n\n`;
  let htmlBody = `<div style="font-family:sans-serif;color:#2E3A55;line-height:1.5;">
    <h2 style="margin:0 0 12px;">Your upcoming orders</h2>`;

  sortedWeekKeys.forEach((weekKey) => {
    const weekStartDate = new Date(weekKey + "T00:00:00");
    const weeksFromNow = Math.round(
      (weekStartDate.getTime() - thisWeekStart.getTime()) / (7 * 24 * 60 * 60 * 1000)
    );

    const label =
      weeksFromNow === 0 ? "This Week" : weeksFromNow === 1 ? "Next Week" : `Week of ${formatWeekRangeLabel(weekStartDate)}`;

    const rangeLabel = formatWeekRangeLabel(weekStartDate);

    textBody += `\n=== ${label} (${rangeLabel}) ===\n`;
    htmlBody += `<h3 style="margin:24px 0 8px;color:#98C5F6;">${label} <span style="color:#888;font-weight:normal;font-size:14px;">(${rangeLabel})</span></h3>`;

    const daysMap = weeks.get(weekKey)!;
    const sortedDayKeys = Array.from(daysMap.keys()).sort();

    for (const dayKey of sortedDayKeys) {
      const dayDate = new Date(dayKey + "T00:00:00");
      const dayLabel = formatDateLabel(dayDate);
      const dayOrders = daysMap.get(dayKey)!;

      textBody += `\n${dayLabel}\n`;
      htmlBody += `<div style="margin:10px 0;"><b>${dayLabel}</b><ul style="margin:4px 0 0;padding-left:18px;">`;

      for (const o of dayOrders) {
        const itemsList = (o.order_items || [])
          .map((it: any) => `${it.qty}× ${it.title}`)
          .join(", ");
        const label = o.order_number ?? `MB-${String(o.id).slice(0, 7).toUpperCase()}`;
        const line = `  • ${o.full_name ?? "Customer"} (${o.phone}) — ${label} — ${itemsList || "no items"} — ${money(o.total)} — ${o.method}${o.method === "delivery" && o.address ? ` (${o.address})` : ""}`;

        textBody += `${line}\n`;
        htmlBody += `<li>${o.full_name ?? "Customer"} (${o.phone}) — <b>${label}</b> — ${itemsList || "no items"} — ${money(o.total)} — ${o.method}${o.method === "delivery" && o.address ? ` (${o.address})` : ""}</li>`;
      }

      htmlBody += `</ul></div>`;
    }
  });

  htmlBody += `</div>`;
  textBody += `\nTotal upcoming orders: ${upcoming.length}\n`;

  await resend.emails.send({
    from: "Moridam Bakes <onboarding@resend.dev>",
    to,
    subject: `Weekly order digest — ${upcoming.length} upcoming order${upcoming.length === 1 ? "" : "s"}`,
    text: textBody,
    html: htmlBody,
  });

  return { ok: true, orderCount: upcoming.length };
}
