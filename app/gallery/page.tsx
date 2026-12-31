"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type GalleryImage = {
    id: string;
    image_url: string;
    alt_text: string | null;
};

export default function GalleryPage() {
    const [images, setImages] = useState<GalleryImage[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/gallery", { cache: "no-store" })
            .then((res) => res.json())
            .then((data) => setImages(Array.isArray(data) ? data : []))
            .finally(() => setLoading(false));
    }, []);

    return (
        <main className="py-14">
            <div className="max-w-[1120px] mx-auto px-5">
                <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2 text-center">
                    From Our Bakery
                </p>
                <h1 className="text-3xl sm:text-4xl font-display font-semibold text-cocoa text-center">
                    Full Gallery
                </h1>
                <p className="mt-3 text-cocoa/60 text-center max-w-lg mx-auto">
                    Every cake and treat we've made for real customers and real celebrations.
                </p>

                {loading ? (
                    <div className="mt-14 text-center text-cocoa/50">Loading…</div>
                ) : images.length === 0 ? (
                    <div className="mt-14 text-center text-cocoa/50">No photos yet — check back soon!</div>
                ) : (
                    <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                        {images.map((img) => (
                            <div
                                key={img.id}
                                className="relative aspect-square rounded-lg overflow-hidden border border-cocoa/15"
                            >
                                <Image
                                    src={img.image_url}
                                    alt={img.alt_text || "Cake by Moridam Bakes"}
                                    fill
                                    sizes="(max-width: 640px) 50vw, 33vw"
                                    className="object-cover hover:scale-105 transition-transform duration-300"
                                />
                            </div>
                        ))}
                    </div>
                )}

                <div className="mt-10 text-center">
                    <Link
                        href="/menu"
                        className="inline-flex h-11 px-7 rounded-full font-semibold text-sm items-center justify-center bg-paprika text-paper hover:bg-paprika-dark transition-colors"
                    >
                        Order Your Own
                    </Link>
                </div>
            </div>
        </main>
    );
}
