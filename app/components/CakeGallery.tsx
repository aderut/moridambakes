import Image from "next/image";
import Link from "next/link";

const GALLERY_IMAGES = [
    { src: "/images/hero-cake-2.jpg", alt: "Custom celebration cakes and cupcakes" },
    { src: "/images/cake-review-1.jpg", alt: "Custom cake by Moridam Bakes" },
    { src: "/images/cake-review-2.jpg", alt: "Celebration cake by Moridam Bakes" },
    { src: "/images/cake.jpg", alt: "Cake by Moridam Bakes" },
    { src: "/images/hero-cake.jpg", alt: "Chocolate drip cake by Moridam Bakes" },
    { src: "/images/cake-review-3.jpg", alt: "Cake by Moridam Bakes" },
    { src: "/images/IMG_7548.jpg", alt: "Cake by Moridam Bakes" },
];

export default function CakeGallery() {
    return (
        <section className="py-14">
            <div className="max-w-[1120px] mx-auto px-5">
                <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2 text-center">
                    From Our Kitchen
                </p>
                <h2 className="text-3xl sm:text-4xl font-display font-semibold text-cocoa text-center">
                    Cake Gallery
                </h2>
                <p className="mt-3 text-cocoa/60 text-center max-w-lg mx-auto">
                    A look at some of the cakes and treats we've made for real customers and real celebrations.
                </p>

                <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 auto-rows-[160px] sm:auto-rows-[220px]">
                    {GALLERY_IMAGES.map((img, i) => (
                        <div
                            key={img.src}
                            className={`relative rounded-lg overflow-hidden border border-cocoa/15 ${
                                i === 0 ? "col-span-2 row-span-2 sm:col-span-2 sm:row-span-2" : ""
                            }`}
                        >
                            <Image
                                src={img.src}
                                alt={img.alt}
                                fill
                                sizes="(max-width: 640px) 50vw, 33vw"
                                className="object-cover hover:scale-105 transition-transform duration-300"
                            />
                        </div>
                    ))}
                </div>

                <div className="mt-8 text-center">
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
