"use client";

import Image from "next/image";
import Link from "next/link";
import { useWishlist } from "@/app/cart/WishlistProvider";

function formatNaira(n: number) {
  return `₦${Number(n || 0).toLocaleString()}`;
}

export default function WishlistPage() {
  const { items, remove } = useWishlist();

  return (
    <div className="bg-paper min-h-screen pt-12 pb-16 font-body">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-5">
        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
          Saved for later
        </p>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold text-cocoa">Your Wishlist</h1>

        {items.length === 0 ? (
          <div className="mt-8 ticket-edge border border-cocoa/15 p-8 sm:p-14 text-center">
            <Image src="/moridam.png" alt="Moridam Bakes" width={56} height={56} className="mx-auto mb-4" />
            <div className="text-lg font-display font-semibold text-cocoa">Nothing saved yet</div>
            <p className="mt-2 text-cocoa/60">Tap the heart on any item to save it here.</p>
            <Link
              href="/menu"
              className="mt-6 inline-flex h-11 px-7 rounded-full font-medium items-center justify-center bg-cocoa text-paper hover:bg-paprika transition-colors"
            >
              Browse the Menu
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div key={item.id} className="ticket-edge border border-cocoa/15 overflow-hidden">
                <div className="relative aspect-[4/3] bg-butter/60">
                  {item.image ? (
                    <Image src={item.image} alt={item.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-crust/40 text-xs font-display italic">
                      No photo
                    </div>
                  )}
                  <button
                    onClick={() => remove(item.id)}
                    className="absolute top-3 right-3 h-9 w-9 rounded-full bg-paper/90 flex items-center justify-center text-paprika hover:bg-paper transition-colors"
                    aria-label={`Remove ${item.title} from wishlist`}
                  >
                    ♥
                  </button>
                </div>
                <div className="p-4">
                  <div className="font-display font-semibold text-cocoa">{item.title}</div>
                  <div className="mt-1 font-ticket text-sm text-paprika-dark">{formatNaira(item.price)}</div>
                  <Link
                    href={`/product/${item.id}`}
                    className="mt-3 block text-center h-10 rounded-full border border-cocoa/20 leading-10 text-sm font-medium text-cocoa hover:border-paprika hover:text-paprika transition-colors"
                  >
                    View item
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
