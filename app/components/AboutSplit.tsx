import Image from "next/image";
import Link from "next/link";
import { MapPin, Mail, Phone } from "lucide-react";

export default function AboutSplit() {
    return (
        <section className="py-14">
            <div className="max-w-[1120px] mx-auto px-5">
                <div className="grid md:grid-cols-2 gap-10 items-center">
                    <div className="relative">
                        <div className="relative h-[360px] rounded-2xl overflow-hidden border border-cocoa/15">
                            <Image
                                src="/images/about-spread.jpg"
                                alt="A cake, cupcakes, and small chops spread by Moridam Bakes"
                                fill
                                sizes="(max-width: 768px) 100vw, 50vw"
                                className="object-cover"
                            />
                        </div>

                        <div className="absolute -bottom-6 left-4 sm:left-6 rounded-lg p-5 shadow-xl w-[calc(100%-2rem)] sm:w-[280px] bg-paper text-cocoa">
                            <div className="font-display font-semibold">Contact us</div>
                            <div className="mt-3 text-sm space-y-2 text-cocoa/80">
                                <div className="flex items-center gap-2">
                                    <Phone className="w-4 h-4" /> +234 814 251 7798
                                </div>
                                <div className="flex items-center gap-2">
                                    <Mail className="w-4 h-4" /> adesinaruth22@gmail.com
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4" /> Port Harcourt, Nigeria
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="md:pl-6">
                        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                            Our Story
                        </p>
                        <h3 className="text-3xl font-display font-semibold text-cocoa">
                            Moridam Bakes started with my mother.
                        </h3>

                        <p className="mt-4 text-cocoa/70 leading-7">
                            She was always in the kitchen, doing entirely too much for one
                            person, and loving every minute of it. Growing up around that,
                            I picked up more from her than I realized at the time.
                        </p>

                        <p className="mt-3 text-cocoa/70 leading-7">
                            My vision is simple: fresh, beautifully made cakes that don't
                            cost more than they should.
                        </p>

                        <Link
                            href="/about"
                            className="mt-6 inline-flex h-11 px-6 rounded-full font-semibold text-sm items-center justify-center bg-paprika text-paper hover:bg-paprika-dark transition-colors"
                        >
                            More About Us
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
