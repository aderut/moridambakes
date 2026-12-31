import Image from "next/image";

const images = [
    "/images/ai/avocado-toast.png",
    "/images/ai/chicken-salad.png",
    "/images/ai/steak-veg.png",
    "/images/ai/chicken-pie.png",
    "/images/ai/meat-pie.png",
    "/images/ai/chin-chin.png",
];

export default function Gallery() {
    return (
        <section className="py-12 bg-butter/40">
            <div className="max-w-[1120px] mx-auto px-5">
                <h2 className="text-2xl font-display font-semibold mb-6">
                    Our Dishes
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {images.map((src) => (
                        <div
                            key={src}
                            className="relative aspect-square rounded-xl overflow-hidden bg-butter/60"
                        >
                            <Image
                                src={src}
                                alt="Food"
                                fill
                                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 17vw"
                                className="object-cover"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
