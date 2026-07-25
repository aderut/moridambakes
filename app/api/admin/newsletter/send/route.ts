import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export const runtime = "nodejs";

const resend = new Resend(process.env.RESEND_API_KEY);

// Protected automatically — this route is under /api/admin/*, which the
// middleware already requires a valid admin login for.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const subject = String(body?.subject ?? "").trim();
    const message = String(body?.message ?? "").trim();

    if (!subject || !message) {
      return NextResponse.json({ error: "Subject and message are both required." }, { status: 400 });
    }
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: "RESEND_API_KEY is not set." }, { status: 500 });
    }

    const { data: subscribers, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .select("name, email");

    if (error) throw new Error(error.message);
    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json({ ok: true, sentCount: 0, failedCount: 0 });
    }

    // Simple HTML wrapper — keeps the message readable without needing
    // the sender to write HTML themselves.
    const htmlFor = (name: string | null) => `
      <div style="font-family:sans-serif;color:#2E3A55;line-height:1.6;max-width:520px;margin:0 auto;">
        ${name ? `<p>Hi ${name.split(" ")[0]},</p>` : `<p>Hi there,</p>`}
        <div style="white-space:pre-wrap;">${message.replace(/</g, "&lt;")}</div>
        <p style="margin-top:24px;color:#888;font-size:13px;">— Moridam Bakes</p>
      </div>
    `;

    let sentCount = 0;
    let failedCount = 0;

    // Sent individually (not one email with everyone in "to") so
    // subscribers never see each other's email addresses.
    for (const sub of subscribers) {
      try {
        await resend.emails.send({
          from: "Moridam Bakes <onboarding@resend.dev>",
          to: sub.email,
          subject,
          html: htmlFor(sub.name),
        });
        sentCount++;
      } catch (e) {
        failedCount++;
      }
    }

    return NextResponse.json({ ok: true, sentCount, failedCount });
  } catch (e: any) {
    console.error("Newsletter send failed:", e?.message);
    return NextResponse.json({ error: e?.message || "Failed to send" }, { status: 500 });
  }
}
