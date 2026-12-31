"use client";

import { compressImage } from "@/app/lib/compressImage";
import { useState } from "react";

export default function LeaveReviewPage() {
    const [name, setName] = useState("");
    const [rating, setRating] = useState(5);
    const [text, setText] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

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
            fd.set("name", name);
            fd.set("rating", String(rating));
            fd.set("text", text);
            if (file) fd.set("image", file);

            const res = await fetch("/api/reviews", { method: "POST", body: fd });
            const data = await res.json().catch(() => null);

            if (!res.ok) {
                setError(data?.error || "Something went wrong. Please try again.");
                return;
            }

            setDone(true);
        } catch {
            setError("Could not reach the server. Check your connection and try again.");
        } finally {
            setSubmitting(false);
        }
    }

    if (done) {
        return (
            <div className="max-w-xl mx-auto px-5 py-24 text-center font-body">
                <span className="stamp w-14 h-14 text-stamp mx-auto mb-4 font-display text-lg">✓</span>
                <h1 className="text-3xl font-display font-semibold text-cocoa mb-3">
                    Thank you!
                </h1>
                <p className="text-cocoa/60">
                    Your review has been submitted and will appear on our site once it's approved.
                </p>
            </div>
        );
    }

    return (
        <div className="max-w-xl mx-auto px-5 py-14 font-body">
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                Your feedback
            </p>
            <h1 className="text-4xl font-display font-semibold text-cocoa mb-2">
                Leave a review
            </h1>
            <p className="text-cocoa/60 mb-10">
                Tell others about your experience with us — it means a lot.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
                <Field label="Your name" required>
                    <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="input"
                        placeholder="e.g. Amaka Johnson"
                    />
                </Field>

                <Field label="Rating" required>
                    <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <button
                                key={n}
                                type="button"
                                onClick={() => setRating(n)}
                                className={`h-11 w-11 rounded-full border text-lg transition-colors ${
                                    n <= rating
                                        ? "bg-paprika text-paper border-paprika"
                                        : "border-cocoa/20 text-cocoa/40 hover:border-paprika"
                                }`}
                                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                            >
                                ★
                            </button>
                        ))}
                    </div>
                </Field>

                <Field label="Your review" required>
                    <textarea
                        required
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        className="input min-h-28"
                        placeholder="What did you order? How was it?"
                    />
                </Field>

                <Field label="Photo (optional)">
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                        className="text-sm"
                    />
                    {preview && (
                        <img
                            src={preview}
                            alt="Preview"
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
                    {submitting ? "Submitting…" : "Submit review"}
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
