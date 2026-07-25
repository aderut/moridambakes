"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function CheckoutSuccessPage() {
  const [orderNumber, setOrderNumber] = useState<string>("");
  const [whatsappHref, setWhatsappHref] = useState<string>("");

  useEffect(() => {
    try {
      const n = sessionStorage.getItem("mc_last_order_number") || "";
      const w = sessionStorage.getItem("mc_last_whatsapp_href") || "";
      setOrderNumber(n);
      setWhatsappHref(w);
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="min-h-screen bg-paper font-body flex items-center justify-center px-5 py-16">
      <div className="max-w-md w-full text-center">
        <span className="stamp w-16 h-16 text-stamp font-display text-xl mx-auto mb-6">✓</span>

        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
          Payment confirmed
        </p>
        <h1 className="text-3xl font-display font-semibold text-cocoa">
          Order placed successfully
        </h1>

        <div className="mt-6 ticket-edge border border-cocoa/15 p-6">
          <p className="text-cocoa/70">
            {orderNumber ? (
              <>Your order number is</>
            ) : (
              <>Your order has been saved.</>
            )}
          </p>
          {orderNumber && (
            <p className="mt-1 font-ticket text-2xl text-paprika-dark">{orderNumber}</p>
          )}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <a
            href={whatsappHref || "https://wa.me/2348142517798"}
            target="_blank"
            rel="noreferrer"
            className="flex-1 h-12 rounded-full bg-stamp text-paper inline-flex items-center justify-center font-medium hover:opacity-90 transition-opacity"
          >
            Send a DM on WhatsApp
          </a>

          <Link
            href="/menu"
            className="flex-1 h-12 rounded-full border border-cocoa/20 text-cocoa inline-flex items-center justify-center font-medium hover:border-paprika hover:text-paprika transition-colors"
          >
            Back to Menu
          </Link>
        </div>

        <p className="text-xs text-cocoa/40 mt-5">
          If WhatsApp didn't open, click the button again.
        </p>
      </div>
    </div>
  );
}
