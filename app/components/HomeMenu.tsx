"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useWishlist } from "@/app/cart/WishlistProvider";

type DbMenuItem = {
    id: string;
    title: string;
    description: string | null;
    price: number;
    category: string;
    image: string | null;
};

type Item = {
    id: string;
    title: string;
    price: number;
    image: string | null;
    category: "cakes" | "smallchops";
};

function normalizeCategory(raw: string): "cakes" | "smallchops" {
    const c = String(raw || "").toLowerCase().trim();
    if (c === "cakes" || c === "cake" || c.includes("valentine")) return "cakes";
    return "smallchops";
}

async function safeJson(res: Response) {
    const text = await res.text();
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

export default function HomeMenu() {
    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        (async () => {
            try {
                const res = await fetch("/api/menu", { cache: "no-store" });
                const data = await safeJson(res);
                const list = Array.isArray(data) ? (data as DbMenuItem[]) : [];
                if (!alive) return;
                setItems(
                    list.map((d) => ({
                        id: d.id,
                        title: d.title,
                        price: Number(d.price ?? 0),
                        image: d.image,
                        category: normalizeCategory(d.category),
                    }))
                );
            } catch {
                // fail silently on the homepage — /menu still works as the full fallback
            } finally {
                if (alive) setLoading(false);
            }
        })();
        return () => {
            alive = false;
        };
    }, []);

    const cakes = items.filter((i) => i.category === "cakes").slice(0, 4);
    const smallChops = items.filter((i) => i.category === "smallchops").slice(0, 4);

    return (
        <section className="py-14 font-body">
            <div className="max-w-[1120px] mx-auto px-5">
                <h2 className="text-3xl font-display font-semibold text-center text-cocoa">
                    Browse Our Menu
                </h2>

                {!loading && cakes.length === 0 && smallChops.length === 0 && (
                    <p className="mt-6 text-center text-cocoa/50 text-sm">
                        Menu items will appear here once added in the admin panel.
                    </p>
                )}

                {/* Cakes */}
                {cakes.length > 0 && (
                    <div className="mt-10">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display font-semibold text-xl text-cocoa">Cakes</h3>
                            <Link href="/menu?category=cakes" className="text-sm text-paprika-dark hover:text-paprika underline underline-offset-4">
                                See all
                            </Link>
                        </div>
                        <ItemGrid items={cakes} />
                    </div>
                )}

                {/* Custom cake CTA */}
                <div className="mt-10 ticket-edge border border-cocoa/15 bg-butter/40 p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                    <div>
                        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                            Something more special?
                        </p>
                        <h3 className="font-display font-semibold text-2xl text-cocoa mb-2">
                            Design a custom cake
                        </h3>
                        <p className="text-cocoa/70 max-w-md">
                            Tiers, theme, colors — tell us what you have in mind and we'll follow
                            up with a quote made for your event.
                        </p>
                    </div>
                    <Link
                        href="/cake-inquiry"
                        className="shrink-0 bg-cocoa text-paper rounded-full px-7 py-3.5 font-medium hover:bg-paprika transition-colors"
                    >
                        Start a cake inquiry
                    </Link>
                </div>

                {/* Small Chops */}
                {smallChops.length > 0 && (
                    <div className="mt-10">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display font-semibold text-xl text-cocoa">Small Chops</h3>
                            <Link href="/menu?category=smallchops" className="text-sm text-paprika-dark hover:text-paprika underline underline-offset-4">
                                See all
                            </Link>
                        </div>
                        <ItemGrid items={smallChops} />
                    </div>
                )}

                <div className="mt-10 text-center">
                    <Link
                        href="/menu"
                        className="inline-flex items-center gap-2 font-semibold text-cocoa underline underline-offset-4 hover:opacity-80"
                    >
                        View full menu →
                    </Link>
                </div>
            </div>
        </section>
    );
}

function ItemGrid({ items }: { items: Item[] }) {
    const { toggle, has } = useWishlist();

    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((item) => {
                const saved = has(item.id);
                return (
                    <div key={item.id} className="ticket-edge border border-cocoa/15 overflow-hidden transition hover:shadow-md hover:-translate-y-1">
                        <div className="relative aspect-[4/3] bg-butter/60">
                            <Link href={`/product/${item.id}`} className="absolute inset-0 block">
                                {item.image ? (
                                    <Image src={item.image} alt={item.title} fill className="object-cover" />
                                ) : (
                                    <div className="absolute inset-0 grid place-items-center text-cocoa/40 text-sm">
                                        No image
                                    </div>
                                )}
                            </Link>
                            <span className="absolute top-3 left-3 bg-paper/90 text-paprika-dark text-[11px] font-ticket uppercase tracking-wide px-2.5 py-1 rounded-full pointer-events-none">
                                {item.category === "cakes" ? "Cake" : "Small Chops"}
                            </span>
                            <button
                                onClick={() =>
                                    toggle({ id: item.id, title: item.title, price: item.price, image: item.image ?? "", category: item.category })
                                }
                                className={`absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center transition-colors ${
                                    saved ? "bg-paprika text-paper" : "bg-paper/90 text-cocoa/50 hover:text-paprika"
                                }`}
                                aria-label={saved ? `Remove ${item.title} from wishlist` : `Save ${item.title} to wishlist`}
                            >
                                ♥
                            </button>
                        </div>

                        <div className="p-4">
                            <div className="font-display font-semibold text-cocoa line-clamp-2">
                                {item.title}
                            </div>
                            <div className="mt-1.5 font-ticket text-sm text-paprika-dark">
                                ₦{item.price.toLocaleString()}
                            </div>
                            <Link
                                href={`/product/${item.id}`}
                                className="mt-3 block text-center h-10 rounded-full bg-cocoa text-paper leading-10 text-sm font-medium hover:bg-paprika transition-colors"
                            >
                                View & Order
                            </Link>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
