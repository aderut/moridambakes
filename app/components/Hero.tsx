import Link from "next/link";
import Image from "next/image";

export default function HeroBistro() {
    return (
        <>
            {/* Mobile — single tall photo, logo + text overlaid directly on it */}
            <section className="lg:hidden relative min-h-[560px] flex flex-col items-center justify-center text-center px-6 py-10">
                <Image
                    src="/images/hero-cake-2.jpg"
                    alt="Freshly baked celebration cakes and cupcakes"
                    fill
                    priority
                    sizes="(max-width: 1023px) 100vw, 64px"
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-cocoa/45" />

                <div className="relative z-10">
                    <Image
                        src="/moridam.png"
                        alt="Moridam Bakes"
                        width={160}
                        height={160}
                        priority
                        className="mx-auto"
                    />

                    <div className="flex items-center justify-center gap-1.5 mt-2 text-[10px] text-paper/90 font-ticket uppercase tracking-tight whitespace-nowrap">
                        <span>Cakes</span>
                        <span className="text-rose">•</span>
                        <span>Small Chops</span>
                        <span className="text-rose">•</span>
                        <span>Custom Orders</span>
                    </div>

                    <div className="mt-8 flex flex-col items-stretch gap-3">
                        <Link
                            href="/menu"
                            className="h-12 px-7 rounded-full bg-paprika text-paper font-semibold inline-flex items-center justify-center whitespace-nowrap hover:bg-paprika-dark transition-colors"
                        >
                            Place an Order
                        </Link>
                        <Link
                            href="/cake-inquiry"
                            className="h-12 px-7 rounded-full border-2 border-paper text-paper font-semibold inline-flex items-center justify-center whitespace-nowrap hover:bg-paper/10 transition-colors"
                        >
                            Design a Custom Cake
                        </Link>
                    </div>
                </div>
            </section>

            {/* Desktop — clean split panel, unchanged */}
            <section className="hidden lg:grid lg:grid-cols-2 min-h-[640px]">
                <div className="bg-paper flex items-center justify-center px-6">
                    <div className="text-center max-w-sm">
                        <Image
                            src="/moridam.png"
                            alt="Moridam Bakes"
                            width={300}
                            height={300}
                            priority
                            className="mx-auto"
                        />

                        <div className="flex items-center justify-center gap-3 mt-2 text-sm text-cocoa/70 font-ticket uppercase tracking-widest">
                            <span>Cakes</span>
                            <span className="text-paprika">•</span>
                            <span>Small Chops</span>
                            <span className="text-paprika">•</span>
                            <span>Custom Orders</span>
                        </div>

                        <div className="mt-8 flex items-center justify-center gap-3">
                            <Link
                                href="/menu"
                                className="h-12 px-7 rounded-full bg-paprika text-paper font-semibold inline-flex items-center justify-center whitespace-nowrap hover:bg-paprika-dark transition-colors"
                            >
                                Place an Order
                            </Link>
                            <Link
                                href="/cake-inquiry"
                                className="h-12 px-7 rounded-full border-2 border-cocoa text-cocoa font-semibold inline-flex items-center justify-center whitespace-nowrap hover:bg-cocoa/5 transition-colors"
                            >
                                Design a Custom Cake
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="relative">
                    <Image
                        src="/images/hero-cake-2.jpg"
                        alt="Freshly baked celebration cakes and cupcakes"
                        fill
                        sizes="50vw"
                        className="object-cover"
                    />
                    <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-paper to-transparent pointer-events-none" />
                </div>
            </section>
        </>
    );
}
