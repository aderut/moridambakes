"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type GalleryImage = {
    id: string;
    image_url: string;
    alt_text: string | null;
};

// Shown only if the admin hasn't added any photos yet, so the section
// never looks empty/broken on a fresh setup.
const FALLBACK_IMAGES: GalleryImage[] = [
    { id: "fallback-1", image_url: "/images/hero-cake-2.jpg", alt_text: "Custom celebration cakes and cupcakes" },
    { id: "fallback-2", image_url: "/images/cake-review-1.jpg", alt_text: "Custom cake by Moridam Bakes" },
    { id: "fallback-3", image_url: "/images/cake-review-2.jpg", alt_text: "Celebration cake by Moridam Bakes" },
    { id: "fallback-4", image_url: "/images/cake.jpg", alt_text: "Cake by Moridam Bakes" },
    { id: "fallback-5", image_url: "/images/hero-cake.jpg", alt_text: "Chocolate drip cake by Moridam Bakes" },
    { id: "fallback-6", image_url: "/images/cake-review-3.jpg", alt_text: "Cake by Moridam Bakes" },
    { id: "fallback-7", image_url: "/images/IMG_7548.jpg", alt_text: "Cake by Moridam Bakes" },
];

export default function CakeGallery() {
    const [images, setImages] = useState<GalleryImage[]>(FALLBACK_IMAGES);

    useEffect(() => {
        fetch("/api/gallery", { cache: "no-store" })
            .then((res) => res.json())
            .then((data) => {
                if (Array.isArray(data) && data.length > 0) {
                    setImages(data.slice(0, 7));
                }
            })
            .catch(() => {
                // Keep the fallback images if the fetch fails for any reason.
            });
    }, []);

    return (
        <section className="py-14">
            <div className="max-w-[1120px] mx-auto px-5">
                <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2 text-center">
                    From Our Bakery
                </p>
                <h2 className="text-3xl sm:text-4xl font-display font-semibold text-cocoa text-center">
                    Cake Gallery
                </h2>
                <p className="mt-3 text-cocoa/60 text-center max-w-lg mx-auto">
                    A look at some of the cakes and treats we've made for real customers and real celebrations.
                </p>

                <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 auto-rows-[160px] sm:auto-rows-[220px]">
                    {images.map((img, i) => (
                        <div
                            key={img.id}
                            className={`relative rounded-lg overflow-hidden border border-cocoa/15 ${
                                i === 0 ? "col-span-2 row-span-2 sm:col-span-2 sm:row-span-2" : ""
                            }`}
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

                <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
                    <Link
                        href="/gallery"
                        className="inline-flex h-11 px-7 rounded-full font-semibold text-sm items-center justify-center border border-cocoa/20 text-cocoa hover:border-paprika hover:text-paprika transition-colors"
                    >
                        View All
                    </Link>
                    <Link
                        href="/menu"
                        className="inline-flex h-11 px-7 rounded-full font-semibold text-sm items-center justify-center bg-paprika text-paper hover:bg-paprika-dark transition-colors"
                    >
                        Order Your Own
                    </Link>
                </div>
            </div>
        </section>
    );
}
