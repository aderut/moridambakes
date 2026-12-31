"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/app/cart/CartProvider";

function formatNaira(n: number) {
  return `₦${Number(n || 0).toLocaleString()}`;
}

export default function CartPage() {
    const { items, total, remove, increase, decrease, clear } = useCart();

  return (
    <div className="bg-paper min-h-screen pt-12 pb-16 font-body">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-5">
        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
          Your order
        </p>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold text-cocoa">Your Cart</h1>

        {items.length === 0 ? (
          <div className="mt-8 ticket-edge border border-cocoa/15 p-8 sm:p-14 text-center">
            <Image src="/moridam.png" alt="Moridam Bakes" width={56} height={56} className="mx-auto mb-4" />
            <div className="text-lg font-display font-semibold text-cocoa">Your cart is empty</div>
            <p className="mt-2 text-cocoa/60">Add something delicious from the menu.</p>

            <Link
              href="/menu"
              className="mt-6 inline-flex h-11 px-7 rounded-full font-medium items-center justify-center bg-cocoa text-paper hover:bg-paprika transition-colors"
            >
              Go to Menu
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-6">
            {/* Items */}
            <div className="ticket-edge border border-cocoa/15 divide-y divide-dashed divide-cocoa/20 overflow-hidden">
              {items.map((i) => (
                <div key={i.lineId} className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    {/* Image + title */}
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="relative h-20 w-20 rounded-lg overflow-hidden bg-butter/60 shrink-0 border border-cocoa/10">
                        {i.image ? (
                          <Image src={i.image} alt={i.title} fill sizes="96px" className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-crust/30 text-xs font-display italic">
                            No photo
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="font-display font-semibold text-cocoa leading-snug break-words">
                          {i.title}
                        </div>

                        {/* addon breakdown */}
                        {i.selectedOptionDetails && i.selectedOptionDetails.length > 0 ? (
                          <div className="mt-1.5 space-y-0.5">
                            {i.selectedOptionDetails.map((d, idx) => (
                              <div key={`${d.group}-${d.label}-${idx}`} className="text-xs text-cocoa/60">
                                <span className="capitalize">{d.group}:</span>{" "}
                                <span className="font-medium text-cocoa/80">{d.label}</span>
                                {d.price > 0 ? (
                                  <span className="ml-1.5 text-paprika-dark font-ticket">
                                    +{formatNaira(d.price)}
                                  </span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        ) : null}

                        <div className="mt-1.5 font-ticket text-sm text-cocoa/60">
                          {formatNaira(i.price)} each
                        </div>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6">
                      <div className="flex items-center border border-cocoa/20 rounded-full">
                        <button
                          type="button"
                          onClick={() => decrease(i.lineId)}
                          className="w-9 h-9 flex items-center justify-center text-cocoa hover:text-paprika transition-colors"
                          aria-label={`Decrease quantity of ${i.title}`}
                        >
                          −
                        </button>
                        <span className="w-7 text-center font-ticket text-sm text-cocoa">{i.qty}</span>
                        <button
                          type="button"
                          onClick={() => increase(i.lineId)}
                          className="w-9 h-9 flex items-center justify-center text-cocoa hover:text-paprika transition-colors"
                          aria-label={`Increase quantity of ${i.title}`}
                        >
                          +
                        </button>
                      </div>

                      <div className="font-ticket text-sm text-paprika-dark w-20 text-right shrink-0">
                        {formatNaira(i.price * i.qty)}
                      </div>

                      <button
                        type="button"
                        onClick={() => remove(i.lineId)}
                        className="text-sm text-cocoa/40 hover:text-paprika transition-colors whitespace-nowrap"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="ticket-edge border border-cocoa/15 p-6 h-fit">
              <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-4">
                Order Summary
              </p>

              <div className="flex items-center justify-between pt-3 border-t border-dashed border-cocoa/20">
                <div className="font-display font-semibold text-lg text-cocoa">Total</div>
                <div className="font-ticket text-xl text-paprika-dark">{formatNaira(total)}</div>
              </div>

              <Link
                href="/checkout"
                className="mt-6 w-full h-12 rounded-full font-medium inline-flex items-center justify-center bg-paprika text-paper hover:bg-paprika-dark transition-colors"
              >
                Checkout
              </Link>

              <Link
                href="/menu"
                className="mt-3 w-full h-11 rounded-full border border-cocoa/20 font-medium flex items-center justify-center text-cocoa hover:border-paprika hover:text-paprika transition-colors"
              >
                Continue shopping
              </Link>

              <button
                type="button"
                onClick={clear}
                className="mt-4 w-full text-center text-sm text-cocoa/40 hover:text-paprika transition-colors"
              >
                Clear cart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
