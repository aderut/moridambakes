import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";
import { sendOrderEmail, sendCustomerConfirmationEmail } from "@/app/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Marks a pending order as paid — but only after independently verifying
// the transaction with Paystack's own API using the secret key. This is
// the fix for orders being trusted purely on the browser's say-so.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const reference = body?.reference ? String(body.reference).trim() : "";
    if (!reference) return NextResponse.json({ error: "Missing payment reference" }, { status: 400 });

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      console.error("CONFIRM PAYMENT ERROR: PAYSTACK_SECRET_KEY not set");
      return NextResponse.json({ error: "Payment verification is not configured" }, { status: 500 });
    }

    // Ask Paystack directly whether this transaction really succeeded —
    // never trust the client's word alone for something involving money.
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store" }
    );
    const verifyData = await verifyRes.json().catch(() => null);

    const paystackSaysSuccess =
      verifyRes.ok && verifyData?.status === true && verifyData?.data?.status === "success";

    if (!paystackSaysSuccess) {
      console.error("CONFIRM PAYMENT: Paystack did not confirm success", verifyData);
      return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
    }

    const { data: order, error: findErr } = await supabaseAdmin
      .from("orders")
      .select("id, order_number, full_name, phone, email, method, address, note, needed_date, subtotal, delivery_fee, total, paid")
      .eq("payment_reference", reference)
      .maybeSingle();

    if (findErr || !order) {
      return NextResponse.json({ error: "Order not found for this reference" }, { status: 404 });
    }

    // Cross-check the amount too — the reference matching isn't enough on
    // its own if someone tried to reuse a reference from a smaller order.
    const paidKobo = Number(verifyData?.data?.amount ?? 0);
    const expectedKobo = Math.round(Number(order.total) * 100);
    if (Math.abs(paidKobo - expectedKobo) > 1) {
      console.error("CONFIRM PAYMENT: amount mismatch", { paidKobo, expectedKobo, reference });
      return NextResponse.json({ error: "Paid amount does not match order total" }, { status: 400 });
    }

    // ✅ Atomic guard: this update only succeeds if the order is still
    // unpaid at the moment it runs. If the Paystack webhook already marked
    // it paid a moment earlier, this affects zero rows — so exactly one of
    // the two paths (this one or the webhook) ends up sending the emails,
    // never both.
    const { data: justPaid } = await supabaseAdmin
      .from("orders")
      .update({ paid: true, status: "new" })
      .eq("id", order.id)
      .eq("paid", false)
      .select("id")
      .maybeSingle();

    if (justPaid) {
      const { data: items } = await supabaseAdmin
        .from("order_items")
        .select("title, qty, unit_price, selected_options")
        .eq("order_id", order.id);

      const emailPayload = {
        orderId: order.id,
        orderNumber: order.order_number,
        fullName: order.full_name,
        phone: order.phone,
        email: order.email,
        method: order.method,
        address: order.address,
        note: order.note,
        neededDate: order.needed_date,
        subtotal: order.subtotal,
        deliveryFee: order.delivery_fee,
        total: order.total,
        items: items ?? [],
      };

      await sendOrderEmail(emailPayload).catch((e) => console.error("OWNER EMAIL ERROR:", e));
      await sendCustomerConfirmationEmail(emailPayload).catch((e) =>
        console.error("CUSTOMER EMAIL ERROR:", e)
      );
    }

    return NextResponse.json({ orderId: order.id, orderNumber: order.order_number }, { status: 200 });
  } catch (e: any) {
    console.error("CONFIRM PAYMENT ERROR:", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}

