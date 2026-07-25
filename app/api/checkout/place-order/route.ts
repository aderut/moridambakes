import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type IncomingItem = {
  title: string;
  qty: number;
  unit_price: number;
  selected_options?: any[] | null;
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

    const full_name = String(body.full_name ?? body.fullName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const method = String(body.method ?? "").trim();
    const address = body.address ? String(body.address).trim() : null;
    const note = body.note ? String(body.note).trim() : null;
    const referenceMedia = body.reference_media ? String(body.reference_media).trim() : null;
    const neededDate = body.needed_date ? String(body.needed_date).trim() : null;

    const items: IncomingItem[] = Array.isArray(body.items) ? body.items : [];
    const total = Number(body.total ?? 0);
    const deliveryFee = Number(body.delivery_fee ?? 0);
    const deliveryDistanceKm = body.delivery_distance_km != null ? Number(body.delivery_distance_km) : null;
    const subtotal = Number(body.subtotal ?? total - deliveryFee);

    const paid = Boolean(body.paid);
    const payment_provider = String(body.payment_provider ?? "paystack").trim();
    const payment_reference = body.payment_reference ? String(body.payment_reference).trim() : "";

    if (!full_name) return NextResponse.json({ error: "Full name is required" }, { status: 400 });
    if (!phone) return NextResponse.json({ error: "Phone is required" }, { status: 400 });
    if (!method) return NextResponse.json({ error: "Method is required" }, { status: 400 });

    // Orders must be placed at least 24 hours before the day they're needed —
    // enforced here too, not just in the UI, since the UI check can be bypassed.
    if (!neededDate) return NextResponse.json({ error: "A needed date is required" }, { status: 400 });
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minDateStr = tomorrow.toISOString().split("T")[0];
    if (neededDate < minDateStr) {
      return NextResponse.json(
        { error: "Orders must be placed at least 24 hours before the date you need them." },
        { status: 400 }
      );
    }
    // Closed days — no orders taken for Sunday (0) or Thursday (4). Enforced
    // here too, not just in the UI, since the UI check can be bypassed.
    const neededDayOfWeek = new Date(neededDate + "T00:00:00").getDay();
    if (neededDayOfWeek === 0 || neededDayOfWeek === 4) {
      return NextResponse.json(
        { error: "We're closed on Sundays and Thursdays — please choose a different date." },
        { status: 400 }
      );
    }
    if (!items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    if (!Number.isFinite(total) || total < 0) return NextResponse.json({ error: "Invalid total" }, { status: 400 });

    // Require payment (keep this if you want Paystack before order is created)
    if (!paid) return NextResponse.json({ error: "Payment required" }, { status: 400 });
    if (!payment_reference) return NextResponse.json({ error: "Missing payment reference" }, { status: 400 });

    // Prevent duplicate order if same reference reused
    const { data: existing } = await supabaseAdmin
      .from("orders")
      .select("id, order_number")
      .eq("payment_reference", payment_reference)
      .maybeSingle();

    if (existing?.id) {
      return NextResponse.json({ orderId: existing.id, orderNumber: existing.order_number }, { status: 200 });
    }

    // 1) create order
    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        full_name,
        phone,
        method,
        address,
        note,
        reference_media: referenceMedia,
        needed_date: neededDate,
        total,
        subtotal,
        delivery_fee: deliveryFee,
        delivery_distance_km: deliveryDistanceKm,
        status: "new",
        paid: true,
        payment_provider,
        payment_reference,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !order) {
      return NextResponse.json({ error: orderErr?.message || "Failed to create order" }, { status: 500 });
    }

    // 2) create order items
    const rows = items.map((it) => ({
      order_id: order.id,
      title: String(it.title ?? "Item").trim(),
      qty: Math.max(1, Number(it.qty ?? 1)),
      unit_price: Number(it.unit_price ?? 0),
      selected_options: it.selected_options ?? null,
      checked: false,
    }));

    const { error: itemsErr } = await supabaseAdmin.from("order_items").insert(rows);

    if (itemsErr) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      return NextResponse.json({ error: itemsErr.message }, { status: 500 });
    }

    return NextResponse.json({ orderId: order.id, orderNumber: order.order_number }, { status: 201 });
  } catch (e: any) {
    console.error("PLACE ORDER ERROR:", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
