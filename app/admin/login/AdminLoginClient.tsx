"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function AdminLoginClient() {
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const res = await fetch("/api/admin/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
            });

            const text = await res.text();
            const data = text ? JSON.parse(text) : null;

            if (!res.ok) {
                setError(data?.error || "Invalid password");
                return;
            }

            router.push("/admin");
        } catch {
            setError("Something went wrong");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-paper pt-24 pb-12 font-body">
            <div className="max-w-[440px] mx-auto px-5">
                <div className="text-center mb-6">
                    <Image src="/moridam.png" alt="Moridam Bakes" width={64} height={64} className="mx-auto" />
                </div>
                <div className="ticket-edge border border-cocoa/15 p-7">
                    <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                        Admin
                    </p>
                    <h1 className="text-3xl font-display font-semibold text-cocoa">Sign in</h1>

                    <p className="mt-2 text-cocoa/60 text-sm">
                        Enter your admin password to manage the website.
                    </p>

                    {error && (
                        <div className="mt-4 rounded-lg border border-paprika/30 bg-paprika/10 p-3 text-sm text-paprika-dark">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <label className="block">
                            <div className="text-sm font-medium text-cocoa mb-1.5">Password</div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full h-11 rounded-lg border border-cocoa/20 bg-paper px-3.5 text-cocoa outline-none focus:border-paprika"
                                placeholder="••••••••"
                                required
                            />
                        </label>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-11 rounded-full font-medium bg-cocoa text-paper hover:bg-paprika transition-colors disabled:opacity-60"
                        >
                            {loading ? "Signing in…" : "Sign in"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
