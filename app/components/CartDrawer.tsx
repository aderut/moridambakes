"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/app/cart/CartProvider";

function formatNaira(n: number) {
    return `₦${Number(n || 0).toLocaleString()}`;
}

export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { items, total, remove, increase, decrease } = useCart();

    return (
        <>
            {/* Backdrop */}
            <div
                onClick={onClose}
                className={`fixed inset-0 bg-cocoa/40 z-[60] transition-opacity ${
                    open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                }`}
            />

            {/* Panel */}
            <div
                className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-paper z-[70] shadow-2xl transition-transform duration-300 flex flex-col ${
                    open ? "translate-x-0" : "translate-x-full"
                }`}
            >
                <div className="flex items-center justify-between px-5 sm:px-6 py-5 border-b border-cocoa/10">
                    <h2 className="text-2xl font-display font-semibold text-cocoa">Your Bag</h2>
                    <button
                        onClick={onClose}
                        className="h-9 w-9 rounded-full bg-butter/60 text-cocoa flex items-center justify-center hover:bg-butter transition-colors"
                        aria-label="Close cart"
                    >
                        ×
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
                    {items.length === 0 ? (
                        <div className="text-center py-16">
                            <Image src="/moridam.png" alt="Moridam Bakes" width={48} height={48} className="mx-auto mb-4" />
                            <p className="text-cocoa/60">Your bag is empty.</p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {items.map((i) => (
                                <div key={i.lineId} className="flex gap-4 pb-5 border-b border-dashed border-cocoa/15 last:border-0">
                                    <div className="relative h-16 w-16 rounded-lg overflow-hidden bg-butter/60 shrink-0 border border-cocoa/10">
                                        {i.image ? (
                                            <Image src={i.image} alt={i.title} fill sizes="96px" className="object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-crust/30 text-[10px] font-display italic">
                                                No photo
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="font-display font-semibold text-cocoa text-sm leading-snug">{i.title}</div>
                                        <div className="mt-1 font-ticket text-xs text-cocoa/50">{formatNaira(i.price)}</div>

                                        <div className="mt-2 flex items-center justify-between">
                                            <div className="flex items-center border border-cocoa/20 rounded-full">
                                                <button
                                                    onClick={() => decrease(i.lineId)}
                                                    className="w-7 h-7 flex items-center justify-center text-cocoa hover:text-paprika text-sm"
                                                    aria-label={`Decrease ${i.title}`}
                                                >
                                                    −
                                                </button>
                                                <span className="w-6 text-center font-ticket text-xs text-cocoa">{i.qty}</span>
                                                <button
                                                    onClick={() => increase(i.lineId)}
                                                    className="w-7 h-7 flex items-center justify-center text-cocoa hover:text-paprika text-sm"
                                                    aria-label={`Increase ${i.title}`}
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <button
                                                onClick={() => remove(i.lineId)}
                                                className="text-xs text-cocoa/40 hover:text-paprika underline underline-offset-2"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>

                                    <div className="font-ticket text-sm text-paprika-dark shrink-0">
                                        {formatNaira(i.price * i.qty)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {items.length > 0 && (
                    <div className="px-5 sm:px-6 py-5 border-t border-cocoa/10 bg-butter/20">
                        <div className="flex items-center justify-between mb-4">
                            <span className="font-display font-semibold text-lg text-cocoa">Subtotal</span>
                            <span className="font-ticket text-xl text-paprika-dark">{formatNaira(total)}</span>
                        </div>
                        <Link
                            href="/checkout"
                            onClick={onClose}
                            className="block text-center h-12 rounded-full bg-paprika text-paper leading-[3rem] font-medium hover:bg-paprika-dark transition-colors"
                        >
                            Checkout
                        </Link>
                        <Link
                            href="/cart"
                            onClick={onClose}
                            className="block text-center h-12 mt-2.5 rounded-full border border-cocoa/20 text-cocoa leading-[2.9rem] font-medium hover:border-paprika hover:text-paprika transition-colors"
                        >
                            View Cart
                        </Link>
                    </div>
                )}
            </div>
        </>
    );
}
