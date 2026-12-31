"use client";

import { compressImage } from "@/app/lib/compressImage";
import { useState } from "react";

const CAKE_TYPES = ["Birthday", "Wedding", "Anniversary", "Baby Shower", "Other"];
const TIER_OPTIONS = ["1 tier", "2 tiers", "3 tiers", "4+ tiers", "Not sure yet"];

export default function CakeInquiryPage() {
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [cakeType, setCakeType] = useState(CAKE_TYPES[0]);
    const [tiers, setTiers] = useState(TIER_OPTIONS[0]);
    const [eventDate, setEventDate] = useState("");
    const [details, setDetails] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);
    const [waMessage, setWaMessage] = useState<string | null>(null);

    async function handleFile(original: File | null) {
        const f = original ? await compressImage(original) : null;
        setFile(f);
        setPreview(f ? URL.createObjectURL(f) : null);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setSubmitting(true);

        try {
            const fd = new FormData();
            fd.set("fullName", fullName);
            fd.set("phone", phone);
            fd.set("email", email);
            fd.set("cakeType", cakeType);
            fd.set("tiers", tiers);
            fd.set("eventDate", eventDate);
            fd.set("details", details);
            if (file) fd.set("referenceImage", file);

            const res = await fetch("/api/cake-inquiry", { method: "POST", body: fd });
            const data = await res.json().catch(() => null);

            if (!res.ok) {
                setError(data?.error || "Something went wrong. Please try again.");
                return;
            }

            setWaMessage(data?.waMessage ?? null);
            setDone(true);
        } catch {
            setError("Could not reach the server. Check your connection and try again.");
        } finally {
            setSubmitting(false);
        }
    }

    if (done) {
        const adminNumber = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER;
        const waLink = adminNumber && waMessage ? `https://wa.me/${adminNumber}?text=${waMessage}` : null;

        return (
            <div className="max-w-xl mx-auto px-5 py-24 text-center font-body">
                <span className="stamp w-14 h-14 text-stamp mx-auto mb-4 font-display text-lg">✓</span>
                <h1 className="text-3xl font-display font-semibold text-cocoa mb-3">
                    Inquiry sent!
                </h1>
                <p className="text-cocoa/60 mb-6">
                    Thanks, {fullName.split(" ")[0]}! We've got your cake details and will get
                    back to you shortly with a quote based on your design.
                </p>

                {waLink && (
                    <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block h-12 px-6 rounded-full bg-stamp text-paper font-medium leading-[3rem] hover:opacity-90 transition-opacity"
                    >
                        Also send this on WhatsApp →
                    </a>
                )}
                <p className="text-xs text-cocoa/40 mt-4">
                    Optional — sending it on WhatsApp too can get you a faster reply.
                </p>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-5 py-14 font-body">
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                Custom cakes
            </p>
            <h1 className="text-4xl font-display font-semibold text-cocoa mb-2">
                Tell us about your cake
            </h1>
            <p className="text-cocoa/60 mb-10">
                Every custom cake is priced by design — tiers, size, and detail all affect the
                cost. Send us your idea and we'll follow up with a quote.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                    <Field label="Full name" required>
                        <input
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="input"
                            placeholder="e.g. Amaka Johnson"
                        />
                    </Field>
                    <Field label="Phone number" required>
                        <input
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="input"
                            placeholder="e.g. 0803 123 4567"
                        />
                    </Field>
                </div>

                <Field label="Email (optional, for a written quote)">
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input"
                        placeholder="you@example.com"
                    />
                </Field>

                <div className="grid sm:grid-cols-2 gap-5">
                    <Field label="Cake type" required>
                        <select
                            value={cakeType}
                            onChange={(e) => setCakeType(e.target.value)}
                            className="input bg-paper"
                        >
                            {CAKE_TYPES.map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Tiers">
                        <select
                            value={tiers}
                            onChange={(e) => setTiers(e.target.value)}
                            className="input bg-paper"
                        >
                            {TIER_OPTIONS.map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </Field>
                </div>

                <Field label="Event date (optional)">
                    <input
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="input"
                    />
                </Field>

                <Field label="Describe the design you have in mind" required>
                    <textarea
                        required
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        className="input min-h-28"
                        placeholder="Flavor, colors, theme, any inspiration — the more detail, the more accurate your quote."
                    />
                </Field>

                <Field label="Reference photo (optional)">
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                        className="text-sm"
                    />
                    {preview && (
                        <img
                            src={preview}
                            alt="Reference preview"
                            className="mt-3 h-32 w-32 rounded-lg object-cover border border-cocoa/20"
                        />
                    )}
                </Field>

                {error && <p className="text-paprika-dark text-sm">{error}</p>}

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-12 rounded-full bg-paprika text-paper font-medium hover:bg-paprika-dark transition-colors disabled:opacity-60"
                >
                    {submitting ? "Sending…" : "Send inquiry"}
                </button>
            </form>

            <style jsx global>{`
                .input {
                    width: 100%;
                    border: 1px solid rgba(46, 28, 18, 0.2);
                    border-radius: 0.5rem;
                    padding: 0.65rem 0.9rem;
                    background: #fdf6f0;
                    color: #2e3a55;
                }
                .input:focus {
                    outline: 2px solid #98c5f6;
                    outline-offset: 1px;
                }
            `}</style>
        </div>
    );
}

function Field({
    label,
    required,
    children,
}: {
    label: string;
    required?: boolean;
    children: React.ReactNode;
}) {
    return (
        <label className="block">
            <span className="text-sm font-medium text-cocoa mb-1.5 block">
                {label} {required && <span className="text-paprika">*</span>}
            </span>
            {children}
        </label>
    );
}
