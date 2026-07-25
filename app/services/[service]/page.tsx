"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

const BEIGE = "#E4EFFC";
const TEXT = "#2E3A55";

export default function ServiceBookingPage() {
    return (
        <Suspense fallback={<div className="max-w-2xl mx-auto px-5 py-14 text-cocoa/50 font-body">Loading…</div>}>
            <ServiceBookingForm />
        </Suspense>
    );
}

function ServiceBookingForm() {
    const searchParams = useSearchParams();
    const service = searchParams.get("service") ?? "";

    const [form, setForm] = useState({
        fullName: "",
        phone: "",
        email: "",
        eventDate: "",
        guests: 20,
        location: "",
        notes: "",
    });

    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
        setForm((p) => ({ ...p, [key]: value }));
    }

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        // ✅ Make sure service exists (so API won't reject you)
        const safeService = String(service ?? "").trim();
        if (!safeService) {
            setError("Service is missing. Please go back and select a service again.");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch("/api/service-booking", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ service: safeService, ...form }),
            });

            const text = await res.text();
            let data: any = null;
            try {
                data = text ? JSON.parse(text) : null;
            } catch {}

            if (!res.ok) {
                setError(data?.error || "Failed to send request");
                return;
            }

            setSubmitted(true);
        } catch {
            setError("Failed to send request. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    if (submitted) {
        return (
            <div className="max-w-2xl mx-auto px-5 py-14 font-body">
                <div className="text-xl font-display font-semibold text-cocoa">Request sent ✅</div>
                <p className="mt-2 text-cocoa/60">
                    Your booking request has been emailed to Moridam Bakes.
                </p>

                <div className="mt-5 ticket-edge border border-cocoa/15 p-4 text-sm">
                    <div className="font-display font-semibold text-cocoa capitalize">{service.replace(/-/g, " ")} booking</div>
                    <div className="mt-2 text-cocoa/80">
                        Guests: <span className="font-semibold">{form.guests}</span>
                    </div>
                    <div className="text-cocoa/80">
                        Date: <span className="font-semibold">{form.eventDate || "Not set"}</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-5 py-14 font-body">
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                Book with us
            </p>
            <h1 className="text-3xl font-display font-semibold text-cocoa mb-2 capitalize">
                {service ? service.replace(/-/g, " ") : "Book your event"}
            </h1>
            <p className="text-cocoa/60 mb-8">
                Fill in your details and we'll follow up to confirm.
            </p>

            <form onSubmit={onSubmit} className="space-y-4">
            {error && (
                <div className="rounded-lg border border-paprika/30 bg-paprika/10 p-3 text-sm text-paprika-dark">
                    {error}
                </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
                <Field label="Full Name">
                    <input
                        value={form.fullName}
                        onChange={(e) => update("fullName", e.target.value)}
                        className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3 outline-none focus:border-paprika"
                        placeholder="Your name"
                        required
                    />
                </Field>

                <Field label="Phone Number">
                    <input
                        value={form.phone}
                        onChange={(e) => update("phone", e.target.value)}
                        className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3 outline-none focus:border-paprika"
                        placeholder="+234..."
                        required
                    />
                </Field>

                <Field label="Email (optional)">
                    <input
                        value={form.email}
                        onChange={(e) => update("email", e.target.value)}
                        className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3 outline-none focus:border-paprika"
                        placeholder="you@email.com"
                        type="email"
                    />
                </Field>

                <Field label="Event Date">
                    <input
                        value={form.eventDate}
                        onChange={(e) => update("eventDate", e.target.value)}
                        className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3 outline-none focus:border-paprika"
                        type="date"
                        required
                    />
                </Field>

                <Field label="Number of Guests">
                    <input
                        value={form.guests}
                        onChange={(e) => update("guests", Number(e.target.value))}
                        className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3 outline-none focus:border-paprika"
                        type="number"
                        min={1}
                        max={2000}
                        required
                    />
                </Field>

                <Field label="Location (optional)">
                    <input
                        value={form.location}
                        onChange={(e) => update("location", e.target.value)}
                        className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3 outline-none focus:border-paprika"
                        placeholder="Port Harcourt..."
                    />
                </Field>
            </div>

            <Field label="Extra Notes (optional)">
        <textarea
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            className="w-full min-h-[110px] rounded-lg border border-cocoa/20 bg-paper p-3 outline-none focus:border-paprika"
            placeholder="Tell us what you need (food preferences, time, theme, etc.)"
        />
            </Field>

            <button
                type="submit"
                disabled={loading}
                className="h-11 px-6 rounded-full font-medium bg-cocoa text-paper hover:bg-paprika transition-colors disabled:opacity-60"
            >
                {loading ? "Sending…" : "Submit Request"}
            </button>
            </form>
        </div>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block">
            <div className="text-sm font-semibold text-[var(--ink)] mb-2">{label}</div>
            {children}
        </label>
    );
}
