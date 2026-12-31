import Image from "next/image";
import Link from "next/link";

const STEPS = [
    {
        n: 1,
        title: "Order & Customize",
        desc: "Pick your size, flavor, and design — or send us a picture and we'll bring it to life.",
    },
    {
        n: 2,
        title: "Baked Fresh",
        desc: "Nothing sits and waits. Every cake and tray is made after your order comes in, not before.",
    },
    {
        n: 3,
        title: "Finished By Hand",
        desc: "From the icing to the last detail, every order is checked before it leaves the kitchen.",
    },
];

const VALUES = [
    {
        title: "Quality",
        desc: "We'd rather turn down a rushed order than serve something we're not proud of.",
    },
    {
        title: "Craft",
        desc: "Every recipe is tested and refined until the flavor and finish feel effortless.",
    },
    {
        title: "Community",
        desc: "Moridam Bakes is built on word of mouth — real customers, real celebrations.",
    },
    {
        title: "Freshness",
        desc: "We bake to order, not to a shelf — so what you get is always made for you.",
    },
];

export default function AboutPage() {
    return (
        <div className="bg-paper font-body">
            {/* Hero / story */}
            <section className="max-w-[900px] mx-auto px-5 pt-16 pb-14 text-center">
                <span className="inline-block bg-butter/60 text-paprika-dark text-xs font-ticket uppercase tracking-widest px-4 py-1.5 rounded-full">
                    Our Story
                </span>
                <h1 className="mt-5 text-4xl sm:text-5xl font-display font-semibold text-cocoa">
                    About Moridam Bakes
                </h1>
                <p className="mt-3 text-cocoa/60 text-lg">
                    The hands, the oven, and the orders behind every cake.
                </p>

                <div className="mt-8 space-y-5 text-cocoa/80 leading-relaxed max-w-2xl mx-auto">
                    <p>
                        Moridam Bakes started with my mother. She was always in the
                        kitchen, cooking, baking, doing entirely too much for one
                        person, and loving every minute of it. Growing up around that, I
                        picked up more from her than I realized at the time.
                    </p>
                    <p>
                        Most people who know me know me from somewhere else entirely,
                        from other work I've done, not the kitchen, so when I started
                        taking baking seriously, a lot of people were surprised. They
                        didn't expect it from me. But it felt like the most natural
                        thing in the world, something I'd grown up around, and then
                        chose for myself.
                    </p>
                    <p>
                        My vision for Moridam Bakes is simple: fresh, beautifully made
                        cakes that don't cost more than they should. Good quality
                        shouldn't be out of reach, every cake that leaves this kitchen
                        is one I'd be proud to put my own name on.
                    </p>
                </div>
            </section>

            {/* Banner photo */}
            <section className="max-w-[1120px] mx-auto px-5 pb-14">
                <div className="relative aspect-[16/7] rounded-lg overflow-hidden border border-cocoa/15 shadow-sm">
                    <Image
                        src="/images/about-spread.jpg"
                        alt="A cake, cupcakes, and small chops spread by Moridam Bakes"
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                    />
                </div>
            </section>

            {/* Meet the founder */}
            <section className="max-w-[900px] mx-auto px-5 pb-14">
                <div className="rounded-lg border border-cocoa/15 bg-butter/30 p-8 sm:p-10 flex flex-col sm:flex-row items-center gap-8 text-center sm:text-left">
                    <div className="h-32 w-32 rounded-full overflow-hidden shrink-0 border-2 border-cocoa/15 relative">
                        <Image src="/images/ruth-founder.jpg" alt="Ruth, founder of Moridam Bakes" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
                    </div>
                    <div>
                        <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
                            The Face Behind The Brand
                        </p>
                        <h2 className="text-2xl font-display font-semibold text-cocoa">Ruth</h2>
                        <p className="mt-2 text-cocoa/70">
                            Founder and baker at Moridam Bakes. Every cake that goes out
                            the door has been through my hands, start to finish.
                        </p>
                    </div>
                </div>
            </section>

            {/* Mission */}
            <section className="bg-butter/40 py-14 sm:py-20 px-5">
                <div className="max-w-[900px] mx-auto text-center">
                    <span className="inline-block bg-paper text-paprika-dark text-xs font-ticket uppercase tracking-widest px-4 py-1.5 rounded-full">
                        Our Mission
                    </span>
                    <p className="mt-6 font-display italic text-2xl sm:text-3xl text-cocoa leading-snug">
                        To bring fresh, beautifully made cakes to every celebration,
                        without the premium price tag.
                    </p>
                </div>
            </section>

            {/* Photos */}
            <section className="max-w-[1120px] mx-auto px-5 py-14">
                <div className="grid sm:grid-cols-2 gap-5">
                    <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-cocoa/15 shadow-sm">
                        <Image src="/images/hero-cake.jpg" alt="Custom cake made by Moridam Bakes" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
                    </div>
                    <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-cocoa/15 shadow-sm">
                        <Image src="/images/cake-review-2.jpg" alt="Celebration cake by Moridam Bakes" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
                    </div>
                </div>
            </section>

            {/* How we work */}
            <section className="max-w-[1120px] mx-auto px-5 py-14 text-center">
                <span className="inline-block bg-butter/60 text-paprika-dark text-xs font-ticket uppercase tracking-widest px-4 py-1.5 rounded-full">
                    How We Work
                </span>
                <h2 className="mt-5 text-3xl sm:text-4xl font-display font-semibold text-cocoa">
                    From Order To Cake Stand
                </h2>
                <p className="mt-3 text-cocoa/60">Our process, start to finish.</p>

                <div className="mt-10 grid sm:grid-cols-3 gap-5 text-left">
                    {STEPS.map((s) => (
                        <div key={s.n} className="rounded-lg border border-cocoa/15 shadow-sm p-6">
                            <span className="h-9 w-9 rounded-full bg-cocoa text-paper font-display flex items-center justify-center">
                                {s.n}
                            </span>
                            <div className="mt-4 font-display font-semibold text-lg text-cocoa">{s.title}</div>
                            <p className="mt-2 text-sm text-cocoa/60">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Values — kept light so it doesn't blend into the dark footer below it */}
            <section className="bg-butter/50 py-14 sm:py-20 px-5">
                <div className="max-w-[1120px] mx-auto text-center">
                    <span className="inline-block bg-paper text-paprika-dark text-xs font-ticket uppercase tracking-widest px-4 py-1.5 rounded-full">
                        What We Stand For
                    </span>
                    <h2 className="mt-5 text-3xl sm:text-4xl font-display font-semibold text-cocoa">
                        Our Values
                    </h2>
                    <p className="mt-3 text-cocoa/60">The principles behind every order.</p>

                    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
                        {VALUES.map((v) => (
                            <div key={v.title} className="bg-paper rounded-lg border border-cocoa/10 shadow-sm p-6">
                                <div className="font-display font-semibold text-cocoa">{v.title}</div>
                                <p className="mt-2 text-sm text-cocoa/60">{v.desc}</p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link
                            href="/menu"
                            className="h-12 px-7 rounded-full bg-paprika text-paper font-semibold inline-flex items-center justify-center hover:bg-paprika-dark transition-colors"
                        >
                            Explore the Menu
                        </Link>
                        <Link
                            href="/contact"
                            className="h-12 px-7 rounded-full border border-cocoa/25 text-cocoa font-semibold inline-flex items-center justify-center hover:border-paprika hover:text-paprika transition-colors"
                        >
                            Get in Touch
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
