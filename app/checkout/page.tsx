"use client";

import { compressImage } from "@/app/lib/compressImage";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/app/cart/CartProvider";

const PICKUP_LABEL = "Pickup (Rumuevorlu)";
type Method = "delivery" | "pickup";

type PlaceSuggestion = { label: string; lat: number; lng: number };

declare global {
  interface Window {
    PaystackPop?: any;
  }
}

function buildOrderDetailsText(params: {
  orderId: string | null;
  orderNumber?: string | null;
  method: Method;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  note: string;
  neededDate?: string;
  items: any[];
  total: number;
  deliveryFee?: number;
}) {
  const { orderId, orderNumber, method, fullName, phone, email, address, note, neededDate, items, total, deliveryFee } = params;

  const lines =
    (items || [])
      .map((it: any, idx: number) => {
        const qty = Number(it?.qty ?? 1);
        const unitPrice = Number(it?.unit_price ?? it?.price ?? 0);
        const lineTotal = unitPrice * qty;

        const addonsArr = Array.isArray(it?.selected_options) ? it.selected_options : [];
        const addonsText =
          addonsArr.length > 0
            ? addonsArr
                .map((d: any) => {
                  const group = String(d?.group ?? "").trim();
                  const label = String(d?.label ?? "").trim();
                  const p = Number(d?.price ?? 0);
                  return `- ${group}: ${label}${p ? ` (+₦${p.toLocaleString()})` : ""}`;
                })
                .join("\n")
            : "";

        return `${idx + 1}. ${String(it?.title ?? "Item").trim()} x${qty} — ₦${lineTotal.toLocaleString()}${
          addonsText ? `\n${addonsText}` : ""
        }`;
      })
      .join("\n\n") || "No items";

  const noteLine = note?.trim() ? `\nNote: ${note.trim()}` : "";
  const deliveryLine = deliveryFee && deliveryFee > 0 ? `\nDelivery fee: ₦${deliveryFee.toLocaleString()}` : "";
  const neededLine = neededDate ? `\nNeeded on: ${neededDate}` : "";

  return `Hello Moridam Bakes 👋

I have placed an order successfully.

Order: ${orderNumber ?? orderId ?? "N/A"}
Order Method: ${method}${neededLine}

Customer:
Name: ${fullName}
Phone: ${phone}
Email: ${email}

Address:
${address}${noteLine}

Items:
${lines}${deliveryLine}

Total: ₦${Number(total || 0).toLocaleString()}
`;
}

async function safeJson(res: Response) {
  const text = await res.text();
  if (!text) return { json: null, text: "" };
  try {
    return { json: JSON.parse(text), text };
  } catch {
    return { json: null, text };
  }
}

function loadPaystackScript() {
  return new Promise<void>((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));
    if (window.PaystackPop) return resolve();

    const existing = document.querySelector('script[src="https://js.paystack.co/v1/inline.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Paystack script")));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paystack script"));
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const cart = useCart() as any;

  const rawItems = cart?.items ?? cart?.cartItems ?? [];
  const total = cart?.total ?? cart?.grandTotal ?? cart?.subtotal ?? 0;

  // ✅ supports both clearCart() and clear()
  const clearCartFn = cart?.clearCart ?? cart?.clear;

  const [method, setMethod] = useState<Method>("delivery");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [addressDetails, setAddressDetails] = useState("");
  const [note, setNote] = useState("");
  const [referenceMediaUrl, setReferenceMediaUrl] = useState<string | null>(null);
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);
  const [uploadingReference, setUploadingReference] = useState(false);
  const [referenceUploadError, setReferenceUploadError] = useState<string | null>(null);

  async function handleReferenceUpload(original: File | null) {
    if (!original) return;
    setUploadingReference(true);
    setReferenceUploadError(null);

    try {
      const file = await compressImage(original);
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/checkout/upload-reference", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      setReferenceMediaUrl(data.url);
      setReferenceFileName(file.name);
    } catch (e: any) {
      setReferenceUploadError(e?.message || "Could not upload that file.");
    } finally {
      setUploadingReference(false);
    }
  }
  const [neededDate, setNeededDate] = useState("");

  // ✅ Orders must be placed at least 24 hours before the day the cake is
  // needed — so the earliest selectable date is always tomorrow.
  const minNeededDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0]; // YYYY-MM-DD
  }, []);

  // Closed days — no orders taken for Sunday (0) or Thursday (4).
  function isClosedDay(dateStr: string) {
    if (!dateStr) return false;
    const day = new Date(dateStr + "T00:00:00").getDay();
    return day === 0 || day === 4;
  }

  // ✅ Delivery fee — address search + distance-based quote
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(null);
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [deliveryDistanceKm, setDeliveryDistanceKm] = useState<number | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, []);

  function handleAddressChange(value: string) {
    setAddress(value);
    // Any manual edit invalidates the previous quote — force re-selecting
    // an address so the fee always matches what's actually typed.
    setSelectedPlace(null);
    setDeliveryFee(null);
    setDeliveryDistanceKm(null);
    setDeliveryError(null);

    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (value.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    searchTimer.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch("/api/places/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: value.trim() }),
        });
        const data = await res.json().catch(() => []);
        setSuggestions(Array.isArray(data) ? data : []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  }

  async function selectSuggestion(place: PlaceSuggestion) {
    setAddress(place.label);
    setSelectedPlace(place);
    setSuggestions([]);
    setDeliveryError(null);
    setQuoting(true);

    try {
      const res = await fetch("/api/delivery/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: [place.lng, place.lat] }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setDeliveryError(data?.error || "Could not calculate delivery fee for that address.");
        setDeliveryFee(null);
        setDeliveryDistanceKm(null);
        return;
      }

      setDeliveryFee(Number(data.fee));
      setDeliveryDistanceKm(Number(data.distanceKm));
    } catch {
      setDeliveryError("Could not reach the server to calculate delivery fee.");
    } finally {
      setQuoting(false);
    }
  }

  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [paidRef, setPaidRef] = useState<string | null>(null);

  const finalAddress =
    method === "pickup"
      ? PICKUP_LABEL
      : addressDetails.trim()
      ? `${addressDetails.trim()} — ${address}`
      : address;
  const appliedDeliveryFee = method === "delivery" ? Number(deliveryFee ?? 0) : 0;
  const grandTotal = Number(total || 0) + appliedDeliveryFee;

  const items = useMemo(() => {
    return (rawItems || []).map((it: any) => {
      const qty = Number(it?.qty ?? it?.quantity ?? 1);

      // ✅ it.price is already the full per-unit price (base + addons) —
      // set once when the item was added to cart in ProductClient.tsx.
      // Do NOT add addonsSum on top of it here too, or addon costs get
      // counted twice in this display line (the actual charged total was
      // always correct — this only affected what the summary line showed).
      const unitPrice = Number(it?.price ?? it?.unit_price ?? 0);

      const addonsArr = Array.isArray(it?.selectedOptionDetails)
        ? it.selectedOptionDetails
        : Array.isArray(it?.selected_options)
        ? it.selected_options
        : [];

      return {
        title: String(it?.title ?? it?.name ?? "Item").trim(),
        qty,
        unit_price: unitPrice,
        selected_options: addonsArr,
      };
    });
  }, [rawItems]);

  const canSubmit = useMemo(() => {
    if (!fullName.trim()) return false;
    if (!phone.trim()) return false;
    if (!email.trim()) return false;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return false;
    if (!items || items.length === 0) return false;
    if (method === "delivery" && !address.trim()) return false;
    if (method === "delivery" && !addressDetails.trim()) return false;
    if (method === "delivery" && deliveryFee === null) return false;
    if (!neededDate || neededDate < minNeededDate) return false;
    if (isClosedDay(neededDate)) return false;
    if (!Number.isFinite(Number(grandTotal)) || Number(grandTotal) <= 0) return false;
    return true;
  }, [fullName, phone, email, items, method, address, addressDetails, deliveryFee, grandTotal, neededDate, minNeededDate]);

  async function afterPaymentConfirmed(orderId: string, orderNumber: string | number, reference: string) {
    if (typeof clearCartFn === "function") clearCartFn();

    const whatsappTextNow = buildOrderDetailsText({
      orderId: orderId ?? null,
      orderNumber: orderNumber != null ? String(orderNumber) : null,
      method,
      fullName,
      phone,
      email,
      address: finalAddress,
      note,
      neededDate,
      items,
      total: grandTotal,
      deliveryFee: appliedDeliveryFee,
    });

    const whatsappHrefNow = `https://wa.me/2348142517798?text=${encodeURIComponent(whatsappTextNow)}`;

    sessionStorage.setItem("mc_last_order_number", String(orderNumber ?? orderId ?? ""));
    sessionStorage.setItem("mc_last_whatsapp_href", whatsappHrefNow);

    setFullName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setAddressDetails("");
    setReferenceMediaUrl(null);
    setReferenceFileName(null);
    setNote("");
    setNeededDate("");
    setMethod("delivery");
    setPaidRef(reference);

    router.push("/checkout/success");
  }

  async function onPayWithPaystack(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!canSubmit) {
      setError("Please fill in your details (and address for delivery).");
      return;
    }

    const key = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!key) {
      setError("Missing Paystack public key. Add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY to .env.local");
      return;
    }

    setPaying(true);

    try {
      // ✅ Create the order FIRST, before any money moves. This is the fix
      // for orders vanishing if the browser fails right after a successful
      // payment — by the time Paystack even opens, the order already
      // exists in the database (as "pending_payment").
      const intentPayload = {
        full_name: fullName,
        phone,
        email: email.trim(),
        method,
        address: finalAddress,
        note,
        reference_media: referenceMediaUrl,
        needed_date: neededDate,
        items,
        total: grandTotal,
        subtotal: total,
        delivery_fee: appliedDeliveryFee,
        delivery_distance_km: method === "delivery" ? deliveryDistanceKm : null,
      };

      const intentRes = await fetch("/api/checkout/create-order-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(intentPayload),
      });
      const { json: intentJson, text: intentText } = await safeJson(intentRes);

      if (!intentRes.ok) {
        throw new Error(intentJson?.error || intentText || "Could not start your order. Please try again.");
      }

      const { orderId, orderNumber, reference } = intentJson;

      await loadPaystackScript();

      const amountKobo = Math.round(Number(grandTotal) * 100);
      const PaystackPop = window.PaystackPop;

      if (!PaystackPop || typeof PaystackPop.setup !== "function") {
        throw new Error("Paystack script not loaded. Disable adblock and refresh.");
      }

      const handler = PaystackPop.setup({
        key,
        email: email.trim(),
        amount: amountKobo,
        currency: "NGN",
        ref: reference,
        metadata: {
          custom_fields: [
            { display_name: "Full Name", variable_name: "full_name", value: fullName },
            { display_name: "Phone", variable_name: "phone", value: phone },
            { display_name: "Method", variable_name: "method", value: method },
            { display_name: "Order Number", variable_name: "order_number", value: String(orderNumber ?? "") },
          ],
        },

        callback: (response: any) => {
          const ref = String(response?.reference ?? reference).trim();

          setLoading(true);
          fetch("/api/checkout/confirm-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reference: ref }),
          })
            .then(async (res) => {
              const { json, text } = await safeJson(res);
              if (!res.ok) throw new Error(json?.error || text || "Could not confirm payment");
              return afterPaymentConfirmed(orderId, orderNumber, ref);
            })
            .catch((err: any) => {
              // Payment already succeeded with Paystack and the order already
              // exists (pending_payment) — nothing is lost. Our webhook will
              // confirm it automatically within moments even if this call
              // failed, so this message is honest, not alarming.
              setError(
                err?.message ||
                  `Payment received! We're confirming your order — if you don't hear from us shortly, message us on WhatsApp with reference ${ref}.`
              );
            })
            .finally(() => {
              setLoading(false);
              setPaying(false);
            });
        },

        onClose: () => {
          setPaying(false);
        },
      });

      handler.openIframe();
    } catch (err: any) {
      setError(err?.message || "Failed to start Paystack");
      setPaying(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper font-body">
      <div className="max-w-[1120px] mx-auto px-5 py-10">
        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
          Almost there
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-semibold text-cocoa">Checkout</h1>

        <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-6 items-start pb-24 lg:pb-0">
          <form
            id="checkout-form"
            onSubmit={onPayWithPaystack}
            className="ticket-edge border border-cocoa/15 p-6 sm:p-8 space-y-5"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-cocoa">Full name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-cocoa">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
                  placeholder="080..."
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-cocoa">Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
                placeholder="you@email.com"
                type="email"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-cocoa">Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as Method)}
                  className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
                >
                  <option value="delivery">Delivery</option>
                  <option value="pickup">Pickup</option>
                </select>
              </div>

              <div className="relative">
                <label className="text-sm font-medium text-cocoa">Address</label>
                <input
                  value={method === "pickup" ? PICKUP_LABEL : address}
                  onChange={(e) => handleAddressChange(e.target.value)}
                  disabled={method === "pickup"}
                  className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika disabled:bg-cocoa/5 disabled:text-cocoa/50"
                  placeholder="Start typing your street or area…"
                  autoComplete="off"
                />

                {method === "delivery" && suggestions.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-paper border border-cocoa/20 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                    {suggestions.map((s, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => selectSuggestion(s)}
                        className="w-full text-left px-3.5 py-2.5 text-sm text-cocoa hover:bg-butter/50 border-b border-cocoa/10 last:border-0"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}

                {method === "delivery" && searching && (
                  <p className="mt-1 text-xs text-cocoa/40">Searching…</p>
                )}
              </div>

              {method === "delivery" && (
                <div>
                  <label className="text-sm font-medium text-cocoa">
                    Complete exact address
                  </label>
                  <input
                    value={addressDetails}
                    onChange={(e) => setAddressDetails(e.target.value)}
                    placeholder="House number, street name, closest landmark, bus stop, etc."
                    className="mt-1.5 w-full h-11 px-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
                  />
                  <p className="mt-1 text-xs text-cocoa/50">
                    The search above finds your general area — add your exact house number
                    and any details that help the rider find you.
                  </p>
                </div>
              )}
            </div>

            {method === "delivery" && (
              <div>
                {quoting && (
                  <p className="text-sm text-cocoa/50">Calculating delivery fee…</p>
                )}
                {!quoting && deliveryFee !== null && deliveryDistanceKm !== null && (
                  <div className="rounded-lg border border-stamp/30 bg-stamp/10 px-4 py-3 text-sm text-cocoa">
                    <b>{deliveryDistanceKm.toFixed(1)} km</b> away — delivery fee:{" "}
                    <b className="font-ticket text-paprika-dark">₦{deliveryFee.toLocaleString()}</b>
                  </div>
                )}
                {!quoting && deliveryError && (
                  <p className="text-sm text-paprika-dark">{deliveryError}</p>
                )}
                {!quoting && !deliveryError && deliveryFee === null && address.trim().length > 0 && suggestions.length === 0 && !searching && (
                  <p className="text-xs text-cocoa/40">
                    Select your address from the suggestions above to calculate delivery fee.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-cocoa">
                When do you need this?
              </label>
              <input
                type="date"
                value={neededDate}
                min={minNeededDate}
                onChange={(e) => setNeededDate(e.target.value)}
                className={`mt-1.5 w-full h-11 px-3.5 rounded-lg border bg-paper outline-none focus:border-paprika ${
                  isClosedDay(neededDate) ? "border-paprika-dark" : "border-cocoa/20"
                }`}
              />
              {isClosedDay(neededDate) ? (
                <p className="mt-1.5 text-xs text-paprika-dark font-medium">
                  We're closed on Sundays and Thursdays — please pick another day.
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-cocoa/50">
                  Orders need at least 24 hours' notice. All deliveries go out from 10am onward on your selected day.
                  We're closed on Sundays and Thursdays.
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-cocoa">Note (optional)</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1.5 w-full min-h-[90px] p-3.5 rounded-lg border border-cocoa/20 bg-paper outline-none focus:border-paprika"
                placeholder="Any special instructions?"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-cocoa">
                Saw something you like on our TikTok? (optional)
              </label>
              <p className="mt-1 text-xs text-cocoa/50">
                Upload a screenshot or short video and we'll try to match the look.
              </p>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => handleReferenceUpload(e.target.files?.[0] ?? null)}
                disabled={uploadingReference}
                className="mt-2 w-full text-sm text-cocoa/70 file:mr-3 file:h-10 file:px-4 file:rounded-full file:border-0 file:bg-cocoa file:text-paper file:font-medium hover:file:bg-paprika file:cursor-pointer cursor-pointer"
              />
              {uploadingReference && <p className="mt-1.5 text-xs text-cocoa/50">Uploading…</p>}
              {referenceUploadError && <p className="mt-1.5 text-xs text-paprika-dark">{referenceUploadError}</p>}
              {referenceMediaUrl && !uploadingReference && (
                <p className="mt-1.5 text-xs text-stamp">✓ Attached: {referenceFileName}</p>
              )}
            </div>

            {/* PAYMENT AREA */}
            <div className="ticket-edge border border-cocoa/15 bg-butter/30 p-5">
              <div className="font-display font-semibold text-cocoa">Payment</div>
              <div className="text-sm text-cocoa/60 mt-1 space-y-0.5">
                <div>Items: <b className="font-ticket text-cocoa">₦{Number(total || 0).toLocaleString()}</b></div>
                {appliedDeliveryFee > 0 && (
                  <div>Delivery: <b className="font-ticket text-cocoa">₦{appliedDeliveryFee.toLocaleString()}</b></div>
                )}
                <div>Total to pay: <b className="font-ticket text-paprika-dark">₦{Number(grandTotal || 0).toLocaleString()}</b></div>
              </div>

              {paidRef ? (
                <div className="text-sm mt-3 text-stamp font-medium">
                  Paid ✅ Reference: <b className="font-ticket">{paidRef}</b>
                </div>
              ) : (
                <div className="text-sm mt-2 text-cocoa/60">Click the button below to pay with Paystack.</div>
              )}

              <button
                type="submit"
                disabled={paying || loading || !canSubmit}
                className="mt-4 h-12 px-7 w-full sm:w-auto rounded-full font-medium bg-paprika text-paper hover:bg-paprika-dark transition-colors disabled:opacity-50"
              >
                {paying ? "Opening Paystack…" : loading ? "Saving order…" : "Pay with Paystack"}
              </button>
            </div>

            {error ? (
              <div className="text-sm text-paprika-dark bg-paprika/10 border border-paprika/30 rounded-lg p-3">
                {error}
                <div className="mt-1 text-xs text-paprika-dark/70">
                  Open DevTools → Console. Look for <b>ORDER API ERROR</b>.
                </div>
              </div>
            ) : null}
          </form>

          {/* Order summary */}
          <div className="ticket-edge border border-cocoa/15 p-6 h-fit">
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-4">
              Order Summary
            </p>

            {items.length === 0 ? (
              <p className="text-sm text-cocoa/50">Your cart is empty.</p>
            ) : (
              <div className="space-y-3 pb-4 border-b border-dashed border-cocoa/20">
                {items.map((it: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-sm gap-3">
                    <div className="text-cocoa">
                      {it.qty}× {it.title}
                      {Array.isArray(it.selected_options) && it.selected_options.length > 0 && (
                        <div className="mt-0.5 text-xs text-cocoa/50">
                          {it.selected_options.map((d: any, i: number) => (
                            <div key={i}>
                              {d.group}: {d.label}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="font-ticket text-cocoa/80 shrink-0">
                      ₦{(it.unit_price * it.qty).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 space-y-2">
              {neededDate && (
                <div className="flex items-center justify-between text-sm text-cocoa/70">
                  <span>Needed on</span>
                  <span className="font-ticket">{neededDate}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm text-cocoa/70">
                <span>Items subtotal</span>
                <span className="font-ticket">₦{Number(total || 0).toLocaleString()}</span>
              </div>
              {appliedDeliveryFee > 0 && (
                <div className="flex items-center justify-between text-sm text-cocoa/70">
                  <span>Delivery{deliveryDistanceKm !== null ? ` (${deliveryDistanceKm.toFixed(1)} km)` : ""}</span>
                  <span className="font-ticket">₦{appliedDeliveryFee.toLocaleString()}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-cocoa/10">
                <div className="font-display font-semibold text-lg text-cocoa">Total</div>
                <div className="font-ticket text-xl text-paprika-dark">
                  ₦{Number(grandTotal || 0).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky mobile bottom bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper border-t border-cocoa/15 px-5 py-3 flex items-center justify-between gap-4 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div>
          <div className="text-[11px] text-cocoa/50 uppercase tracking-wide font-ticket">Total</div>
          <div className="font-ticket text-lg text-paprika-dark">₦{Number(grandTotal || 0).toLocaleString()}</div>
        </div>
        <button
          type="submit"
          form="checkout-form"
          disabled={paying || loading || !canSubmit}
          className="h-12 px-7 rounded-full font-medium bg-paprika text-paper hover:bg-paprika-dark transition-colors disabled:opacity-50"
        >
          {paying ? "Opening…" : loading ? "Saving…" : "Pay Now"}
        </button>
      </div>
    </div>
  );
}
