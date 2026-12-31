import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";
import { sendOrderEmail, sendCustomerConfirmationEmail } from "@/app/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// This is the real safety net: Paystack calls this URL directly from their
// own servers whenever a payment completes, whether or not the customer's
// browser is still open. Set this URL in Paystack → Settings → API Keys &
// Webhooks → Webhook URL: https://YOUR-DOMAIN/api/webhooks/paystack
export async function POST(req: Request) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      console.error("PAYSTACK WEBHOOK ERROR: PAYSTACK_SECRET_KEY not set");
      return NextResponse.json({ error: "Not configured" }, { status: 500 });
    }

    const rawBody = await req.text();

    // Verify this request genuinely came from Paystack, not an imposter
    // hitting this URL directly.
    const signature = req.headers.get("x-paystack-signature") || "";
    const expectedSignature = crypto.createHmac("sha512", secretKey).update(rawBody).digest("hex");

    if (signature !== expectedSignature) {
      console.error("PAYSTACK WEBHOOK ERROR: signature mismatch");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    if (event?.event === "charge.success") {
      const reference = String(event?.data?.reference ?? "").trim();
      const paidKobo = Number(event?.data?.amount ?? 0);

      if (reference) {
        const { data: order } = await supabaseAdmin
          .from("orders")
          .select(
            "id, order_number, full_name, phone, email, method, address, note, needed_date, subtotal, delivery_fee, total, paid"
          )
          .eq("payment_reference", reference)
          .maybeSingle();

        if (order && !order.paid) {
          const expectedKobo = Math.round(Number(order.total) * 100);
          if (Math.abs(paidKobo - expectedKobo) <= 1) {
            // ✅ Same atomic guard as confirm-payment — whichever of the two
            // paths gets here first sends the emails, never both.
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
          } else {
            console.error("PAYSTACK WEBHOOK: amount mismatch, not marking paid", {
              reference,
              paidKobo,
              expectedKobo,
            });
          }
        }
      }
    }

    // Always 200 — Paystack retries on non-200, and we've already handled
    // (or intentionally ignored) whatever it sent.
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (e: any) {
    console.error("PAYSTACK WEBHOOK ERROR:", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
