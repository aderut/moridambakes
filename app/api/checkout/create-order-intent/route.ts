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

// Creates the order in "pending_payment" status BEFORE Paystack is ever
// shown to the customer. This is the fix for orders silently vanishing if
// the browser fails right after a successful payment — the order already
// exists in the database by the time money changes hands, it just needs
// to be marked paid afterward (done by /api/checkout/confirm-payment, and
// backed up independently by the Paystack webhook).
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });

    const full_name = String(body.full_name ?? body.fullName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = String(body.email ?? "").trim();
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

    if (!full_name) return NextResponse.json({ error: "Full name is required" }, { status: 400 });
    if (!phone) return NextResponse.json({ error: "Phone is required" }, { status: 400 });
    if (!method) return NextResponse.json({ error: "Method is required" }, { status: 400 });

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
    const neededDayOfWeek = new Date(neededDate + "T00:00:00").getDay();
    if (neededDayOfWeek === 0 || neededDayOfWeek === 4) {
      return NextResponse.json(
        { error: "We're closed on Sundays and Thursdays — please choose a different date." },
        { status: 400 }
      );
    }
    if (!items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    if (!Number.isFinite(total) || total <= 0) return NextResponse.json({ error: "Invalid total" }, { status: 400 });

    // Unique reference generated up front — this is what ties the DB order
    // to the eventual Paystack transaction, before payment even happens.
    const reference = `MC-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        full_name,
        phone,
        email: email || null,
        method,
        address,
        note,
        reference_media: referenceMedia,
        needed_date: neededDate,
        total,
        subtotal,
        delivery_fee: deliveryFee,
        delivery_distance_km: deliveryDistanceKm,
        status: "pending_payment",
        paid: false,
        payment_provider: "paystack",
        payment_reference: reference,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !order) {
      return NextResponse.json({ error: orderErr?.message || "Failed to create order" }, { status: 500 });
    }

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

    return NextResponse.json(
      { orderId: order.id, orderNumber: order.order_number, reference },
      { status: 201 }
    );
  } catch (e: any) {
    console.error("CREATE ORDER INTENT ERROR:", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
