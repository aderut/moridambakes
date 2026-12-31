

export default function ContactPage() {
    return (
        <>

            <main className="max-w-[1120px] mx-auto px-5 py-10 font-body">
                <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                    Get in touch
                </p>
                <h1 className="text-3xl font-display font-semibold text-cocoa">Contact</h1>

                <div className="mt-6 grid md:grid-cols-2 gap-6">
                    <div className="ticket-edge border border-cocoa/15 p-6">
                        <div className="font-display font-semibold text-cocoa">Our Location</div>
                        <p className="mt-2 text-sm text-cocoa/60">
                            Port Harcourt, Rivers State
                        </p>

                        <div className="mt-4 font-display font-semibold text-cocoa">Hours</div>
                        <p className="mt-2 text-sm text-cocoa/60">
                            Mon–Wed, Fri–Sat: 9:00am – 4:00pm
                        </p>

                        <div className="mt-4 font-display font-semibold text-cocoa">Phone</div>
                        <p className="mt-2 text-sm text-cocoa/60">+234 814 251 7798</p>
                    </div>

                    <form className="ticket-edge border border-cocoa/15 p-6 space-y-3">
                        <input
                            className="w-full h-11 px-4 rounded-lg border border-cocoa/20 bg-paper focus:outline-none focus:border-paprika"
                            placeholder="Your name"
                        />
                        <input
                            className="w-full h-11 px-4 rounded-lg border border-cocoa/20 bg-paper focus:outline-none focus:border-paprika"
                            placeholder="Email"
                            type="email"
                        />
                        <textarea
                            className="w-full min-h-[120px] px-4 py-3 rounded-lg border border-cocoa/20 bg-paper focus:outline-none focus:border-paprika"
                            placeholder="Message"
                        />
                        <button className="w-full h-11 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors">
                            Send Message
                        </button>
                    </form>
                </div>
            </main>

        </>
    );
}
