import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const fullName = String(formData.get("fullName") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const cakeType = String(formData.get("cakeType") ?? "").trim();
    const tiers = String(formData.get("tiers") ?? "").trim();
    const eventDate = String(formData.get("eventDate") ?? "").trim();
    const details = String(formData.get("details") ?? "").trim();
    const file = formData.get("referenceImage") as File | null;

    if (!fullName) return NextResponse.json({ error: "Full name is required" }, { status: 400 });
    if (!phone) return NextResponse.json({ error: "Phone is required" }, { status: 400 });
    if (!cakeType) return NextResponse.json({ error: "Cake type is required" }, { status: 400 });
    if (!details) return NextResponse.json({ error: "Please describe what you have in mind" }, { status: 400 });

    // ✅ Upload reference photo (if provided) — uses the service role client
    // so customers don't need any storage permissions of their own.
    let imageUrl: string | null = null;
    if (file && file.size > 0) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `inquiries/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
      const bytes = new Uint8Array(await file.arrayBuffer());

      const { data, error } = await supabaseAdmin.storage
        .from("cake-inquiries")
        .upload(path, bytes, { contentType: file.type || "image/jpeg", upsert: false });

      if (error) {
        console.error("Reference image upload failed:", error.message);
      } else {
        const { data: pub } = supabaseAdmin.storage.from("cake-inquiries").getPublicUrl(data.path);
        imageUrl = pub.publicUrl;
      }
    }

    // ✅ Save the inquiry so it's never lost even if email/WhatsApp fail
    const { error: dbError } = await supabaseAdmin.from("cake_inquiries").insert({
      full_name: fullName,
      phone,
      email: email || null,
      cake_type: cakeType,
      tiers: tiers || null,
      event_date: eventDate || null,
      details,
      reference_image: imageUrl,
      status: "new",
    });
    if (dbError) console.error("Failed to save inquiry to database:", dbError.message);

    const summary = `New cake inquiry 🎂

Name: ${fullName}
Phone: ${phone}
Email: ${email || "-"}
Cake type: ${cakeType}
Tiers: ${tiers || "-"}
Event date: ${eventDate || "-"}

Details:
${details}

${imageUrl ? `Reference photo: ${imageUrl}` : "No reference photo attached."}`;

    function escapeHtml(s: string) {
      return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    const summaryHtml = `
      <div style="font-family: sans-serif; font-size: 15px; color: #2E3A55; line-height: 1.6;">
        <h2 style="margin: 0 0 12px;">New cake inquiry 🎂</h2>
        <p style="margin: 0 0 4px;"><b>Name:</b> ${escapeHtml(fullName)}</p>
        <p style="margin: 0 0 4px;"><b>Phone:</b> ${escapeHtml(phone)}</p>
        <p style="margin: 0 0 4px;"><b>Email:</b> ${escapeHtml(email || "-")}</p>
        <p style="margin: 0 0 4px;"><b>Cake type:</b> ${escapeHtml(cakeType)}</p>
        <p style="margin: 0 0 4px;"><b>Tiers:</b> ${escapeHtml(tiers || "-")}</p>
        <p style="margin: 0 0 12px;"><b>Event date:</b> ${escapeHtml(eventDate || "-")}</p>
        <p style="margin: 0 0 4px;"><b>Details:</b></p>
        <p style="margin: 0 0 16px; white-space: pre-wrap;">${escapeHtml(details)}</p>
        ${
          imageUrl
            ? `<p style="margin: 0 0 8px;"><b>Reference photo:</b></p>
               <img src="${imageUrl}" alt="Reference photo" style="max-width: 320px; border-radius: 8px; display: block;" />
               <p style="margin: 8px 0 0;"><a href="${imageUrl}">Open full size</a></p>`
            : `<p style="color:#4495EF;">No reference photo attached.</p>`
        }
      </div>
    `;

    // If the storage upload worked, we also attach the original file directly —
    // this way the photo shows up even if the recipient's email client blocks
    // loading remote images by default (a common default in Gmail/Outlook).
    let attachments: { filename: string; content: string }[] | undefined;
    if (file && file.size > 0) {
      try {
        const buf = Buffer.from(await file.arrayBuffer());
        attachments = [{ filename: file.name || "reference-photo.jpg", content: buf.toString("base64") }];
      } catch (e) {
        console.error("Failed to prepare email attachment:", e);
      }
    }

    // ✅ Email — required
    const emailErrors: string[] = [];
    try {
      const to = process.env.ORDERS_NOTIFY_EMAIL || process.env.BOOKINGS_NOTIFY_EMAIL;
      if (!to) throw new Error("ORDERS_NOTIFY_EMAIL not set");
      if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");

      await resend.emails.send({
        from: "Moridam Bakes <onboarding@resend.dev>",
        to,
        subject: `New Cake Inquiry — ${fullName}`,
        text: summary,
        html: summaryHtml,
        attachments,
      });

      if (email) {
        await resend.emails.send({
          from: "Moridam Bakes <onboarding@resend.dev>",
          to: email,
          subject: "We got your cake inquiry! 🎂",
          text: `Hi ${fullName},

Thanks for telling us about your cake! We've received your inquiry and will get back to you shortly with a quote based on your design.

What you told us:
Cake type: ${cakeType}
Tiers: ${tiers || "-"}
Event date: ${eventDate || "-"}
Details: ${details}

Talk soon,
Moridam Bakes`,
        });
      }
    } catch (e: any) {
      emailErrors.push(e?.message || "Email failed");
      console.error("Cake inquiry email failed:", e?.message);
    }

    // ✅ WhatsApp — no server-side sending. Instead we hand the client
    // everything it needs to open a prefilled wa.me link so the customer
    // (or you, from the admin dashboard) can send it with one tap.
    const waMessage = encodeURIComponent(summary);

    return NextResponse.json({ ok: true, waMessage }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
