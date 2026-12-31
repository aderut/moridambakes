import Link from "next/link";
import Image from "next/image";
import { getMenuData } from "@/app/lib/menuData";

// Items saved before categories were admin-manageable may still carry an
// old free-text value like "cake" or "valentine" — fold those into the
// "cakes" slug so they keep matching the real category.
function normalizeCategory(raw: string): string {
    const c = String(raw || "").toLowerCase().trim();
    if (c === "cake" || c.includes("valentine")) return "cakes";
    return c || "cakes";
}

// Runs on the server, so the menu cards arrive with the page itself.
export default async function HomeMenu() {
    const { items: rows, categories } = await getMenuData();
    const items = rows.map((d) => ({
        id: d.id,
        title: d.title,
        image: d.image,
        category: normalizeCategory(d.category),
    }));

    // One card per category: the first item found in that category is shown
    // as the "face" of the category. Clicking it opens the whole category.
    const cards = categories
        .map((c) => ({ category: c, item: items.find((i) => i.category === c.slug) }))
        .filter((c) => !!c.item) as { category: (typeof categories)[number]; item: (typeof items)[number] }[];

    return (
        <section className="py-14 font-body">
            <div className="max-w-[1120px] mx-auto px-5">
                <h2 className="text-3xl font-display font-semibold text-center text-cocoa">
                    Browse Our Menu
                </h2>

                {cards.length === 0 && (
                    <p className="mt-6 text-center text-cocoa/50 text-sm">
                        Menu items will appear here once added in the admin panel.
                    </p>
                )}

                {cards.length > 0 && (
                    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {cards.map(({ category, item }, idx) => (
                            <Link
                                key={category.id}
                                href={`/menu?category=${category.slug}`}
                                className="group ticket-edge border border-cocoa/15 overflow-hidden transition hover:shadow-md hover:-translate-y-1 block"
                            >
                                <div className="relative aspect-[4/3] bg-butter/60">
                                    {item.image ? (
                                        <Image
                                            src={item.image}
                                            alt={item.title}
                                            fill
                                            priority={idx < 3}
                                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="absolute inset-0 grid place-items-center text-cocoa/40 text-sm">
                                            No image
                                        </div>
                                    )}
                                </div>

                                <div className="p-5 text-center">
                                    <div className="font-display font-semibold text-xl text-cocoa">
                                        {category.name}
                                    </div>
                                    <div className="mt-2 inline-block h-10 rounded-full bg-cocoa text-paper px-6 leading-10 text-sm font-medium group-hover:bg-paprika transition-colors">
                                        View all {category.name}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Custom cake CTA */}
                <div className="mt-12 ticket-edge border border-cocoa/15 bg-butter/40 p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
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
