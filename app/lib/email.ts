import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

type OrderItemRow = {
  title: string;
  qty: number;
  unit_price: number;
  selected_options?: { group?: string; label?: string; price?: number }[] | null;
};

type OrderEmailPayload = {
  orderId: string;
  orderNumber: string | number;
  fullName: string;
  phone: string;
  email?: string | null;
  method: string;
  address?: string | null;
  note?: string | null;
  neededDate?: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: OrderItemRow[];
};

const formatMoney = (n: number) => `₦${Number(n || 0).toLocaleString()}`;

function formatItemsText(items: OrderItemRow[]) {
  return items
    .map((i) => {
      const lineTotal = Number(i.unit_price || 0) * Number(i.qty || 1);
      const optionsLines = Array.isArray(i.selected_options)
        ? i.selected_options
            .filter((o) => o?.label)
            .map((o) => {
              const pricePart = Number(o.price || 0) > 0 ? ` +${formatMoney(o.price || 0)}` : "";
              return `   - ${o.group ? o.group + ": " : ""}${o.label}${pricePart}`;
            })
        : [];

      return [`• ${i.title} x${i.qty} — ${formatMoney(lineTotal)}`, ...optionsLines].join("\n");
    })
    .join("\n\n");
}

/** Notifies YOU (the bakery owner) that a new paid order came in. */
export async function sendOrderEmail(payload: OrderEmailPayload) {
  const to = process.env.ORDERS_NOTIFY_EMAIL;
  if (!to) throw new Error("ORDERS_NOTIFY_EMAIL not set");
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");

  const itemsLines = formatItemsText(payload.items);

  const text = `New order received ✅

Order: ${payload.orderNumber}
Name: ${payload.fullName}
Phone: ${payload.phone}
Email: ${payload.email || "-"}
Method: ${payload.method}
Address: ${payload.address || "-"}
Needed: ${payload.neededDate || "-"}
Note: ${payload.note || "-"}

Items:
${itemsLines}

Subtotal: ${formatMoney(payload.subtotal)}
Delivery: ${formatMoney(payload.deliveryFee || 0)}
Total: ${formatMoney(payload.total)}
`;

  await resend.emails.send({
    from: "Moridam Orders <onboarding@resend.dev>",
    to,
    subject: `New Order ${payload.orderNumber} — ${formatMoney(payload.total)}`,
    text,
  });
}

/** Confirms the order directly with the customer who placed it. */
export async function sendCustomerConfirmationEmail(payload: OrderEmailPayload) {
  if (!payload.email) return; // nothing to send to
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");

  const itemsLines = formatItemsText(payload.items);

  const text = `Hi ${payload.fullName},

Thank you for your order! Here's a summary:

Order: ${payload.orderNumber}
Method: ${payload.method}${payload.method === "delivery" ? `\nAddress: ${payload.address || "-"}` : ""}
Needed by: ${payload.neededDate || "-"}

Items:
${itemsLines}

Subtotal: ${formatMoney(payload.subtotal)}
Delivery: ${formatMoney(payload.deliveryFee || 0)}
Total: ${formatMoney(payload.total)}

We'll be in touch if we need anything else from you. Thank you for choosing Moridam Bakes!

— Moridam Bakes
`;

  await resend.emails.send({
    from: "Moridam Bakes <onboarding@resend.dev>",
    to: payload.email,
    subject: `Your Moridam Bakes order ${payload.orderNumber} is confirmed`,
    text,
  });
}
