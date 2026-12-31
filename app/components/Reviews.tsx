"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type Review = {
    id: string;
    name: string;
    rating: number;
    text: string;
    image: string | null;
};

function Stars({ count }: { count: number }) {
    return (
        <div className="flex gap-0.5 text-paprika" aria-label={`${count} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, i) => (
                <span key={i}>{i < count ? "★" : "☆"}</span>
            ))}
        </div>
    );
}

export default function Reviews() {
    const [reviews, setReviews] = useState<Review[] | null>(null);

    useEffect(() => {
        let alive = true;
        (async () => {
            try {
                const res = await fetch("/api/reviews", { cache: "no-store" });
                const data = await res.json().catch(() => null);
                if (!alive) return;
                setReviews(Array.isArray(data?.reviews) ? data.reviews : []);
            } catch {
                if (alive) setReviews([]);
            }
        })();
        return () => {
            alive = false;
        };
    }, []);

    return (
        <section className="py-14 font-body">
            <div className="max-w-[1120px] mx-auto px-5">
                <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2 text-center">
                    Customer love
                </p>
                <h2 className="text-3xl font-display font-semibold text-cocoa text-center">
                    What people are saying
                </h2>

                {reviews === null ? null : reviews.length === 0 ? (
                    <p className="mt-8 text-center text-cocoa/50 text-sm">
                        No reviews yet — be the first to share your experience!
                    </p>
                ) : (
                    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {reviews.map((r) => (
                            <div key={r.id} className="ticket-edge border border-cocoa/15 overflow-hidden flex flex-col">
                                {r.image && (
                                    <div className="relative h-48 w-full bg-butter/60">
                                        <Image src={r.image} alt={`Photo from ${r.name}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                                    </div>
                                )}
                                <div className="p-5 flex-1 flex flex-col">
                                    <Stars count={r.rating} />
                                    <p className="mt-3 text-sm text-cocoa/80 leading-relaxed flex-1">
                                        “{r.text}”
                                    </p>
                                    <p className="mt-4 font-display font-semibold text-cocoa">
                                        — {r.name}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="mt-10 text-center">
                    <Link
                        href="/reviews"
                        className="inline-flex items-center gap-2 font-semibold text-cocoa underline underline-offset-4 hover:opacity-80"
                    >
                        Leave a review →
                    </Link>
                </div>
            </div>
        </section>
    );
}
