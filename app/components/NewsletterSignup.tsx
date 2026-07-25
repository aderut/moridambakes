"use client";

import { useState } from "react";

export default function NewsletterSignup() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setSubmitting(true);

        try {
            const res = await fetch("/api/newsletter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, phone }),
            });
            const data = await res.json().catch(() => null);

            if (!res.ok) {
                setError(data?.error || "Something went wrong. Please try again.");
                return;
            }

            setDone(true);
        } catch {
            setError("Could not reach the server. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="py-14 font-body">
            <div className="max-w-[1120px] mx-auto px-5">
                <div className="ticket-edge border border-cocoa/15 bg-butter/30 p-8 sm:p-12 text-center">
                    <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                        Stay in the loop
                    </p>
                    <h2 className="text-3xl font-display font-semibold text-cocoa">
                        Join the Moridam Bakes Club
                    </h2>
                    <p className="mt-2 text-cocoa/60 max-w-md mx-auto">
                        New flavors, seasonal specials, and offers — straight to your inbox.
                    </p>

                    {done ? (
                        <div className="mt-6 flex items-center justify-center gap-2">
                            <span className="stamp w-10 h-10 text-stamp font-display text-sm">✓</span>
                            <p className="text-cocoa font-medium">You're on the list — thank you!</p>
                        </div>
                    ) : (
                        <form
                            onSubmit={handleSubmit}
                            className="mt-6 max-w-xl mx-auto grid sm:grid-cols-3 gap-3"
                        >
                            <input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Name"
                                className="h-11 px-4 rounded-full border border-cocoa/20 bg-paper outline-none focus:border-paprika sm:col-span-1"
                            />
                            <input
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                type="email"
                                required
                                placeholder="Email address"
                                className="h-11 px-4 rounded-full border border-cocoa/20 bg-paper outline-none focus:border-paprika sm:col-span-1"
                            />
                            <button
                                type="submit"
                                disabled={submitting}
                                className="h-11 px-6 rounded-full bg-paprika text-paper font-medium hover:bg-paprika-dark transition-colors disabled:opacity-60 sm:col-span-1"
                            >
                                {submitting ? "Joining…" : "Join"}
                            </button>

                            {error && (
                                <p className="sm:col-span-3 text-sm text-paprika-dark">{error}</p>
                            )}
                        </form>
                    )}
                </div>
            </div>
        </section>
    );
}
