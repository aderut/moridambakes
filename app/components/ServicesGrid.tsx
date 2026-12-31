import Image from "next/image";
import Link from "next/link";

const services = [
    { title: "Weddings", slug: "weddings", img: "/images/wedding.jpg", desc: "From engagement to reception, we've got you." },
    { title: "Birthdays", slug: "birthdays", img: "/images/Birthday.JPG", desc: "Cakes, small chops, and setup for the big day." },
    { title: "Gender Reveal", slug: "gender-reveal", img: "https://images.unsplash.com/photo-1622987636441-cf0ba0fdbfbd?fm=jpg&q=80&w=1200&auto=format&fit=crop", desc: "Pink or blue — we'll help you celebrate the surprise." },
    { title: "Corporate Events", slug: "corporate-events", img: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?fm=jpg&q=80&w=1200&auto=format&fit=crop", desc: "Meetings, launches, and office celebrations." },
];

export default function ServicesGrid() {
    return (
        <section className="py-14 font-body">
            <div className="max-w-[1120px] mx-auto px-5">
                <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2 text-center sm:text-left">
                    What we do
                </p>
                <h3 className="text-3xl font-display font-semibold text-cocoa text-center sm:text-left">
                    Book us for your next event
                </h3>

                <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {services.map((s) => (
                        <Link
                            key={s.slug}
                            href={`/services/book?service=${s.slug}`}
                            className="group block"
                        >
                            <div className="ticket-edge border border-cocoa/15 overflow-hidden transition hover:shadow-md hover:-translate-y-1">
                                <div className="relative h-40 sm:h-44">
                                    <Image
                                        src={s.img}
                                        alt={s.title}
                                        fill
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-cocoa/0 group-hover:bg-cocoa/10 transition" />
                                </div>
                                <div className="p-4 border-t border-dashed border-cocoa/20">
                                    <div className="font-display font-semibold text-cocoa group-hover:text-paprika transition-colors">
                                        {s.title}
                                    </div>
                                    <p className="mt-1 text-sm text-cocoa/60">
                                        {s.desc}
                                    </p>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
