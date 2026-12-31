"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/expenses", label: "Expenses" },
    { href: "/admin/inquiries", label: "Cake Inquiries" },
    { href: "/admin/reviews", label: "Reviews" },
    { href: "/admin/menu", label: "Menu" },
    { href: "/admin/gallery", label: "Gallery" },
    { href: "/admin/newsletter", label: "Newsletter" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const [mobileOpen, setMobileOpen] = useState(false);

    if (pathname === "/admin/login") {
        return <>{children}</>;
    }

    async function signOut() {
        await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
        router.push("/admin/login");
        router.refresh();
    }

    const sidebarContent = (
        <>
            <div className="font-display text-2xl text-paper mb-10">
                Moridam <span className="text-rose">Bakes</span>
                <div className="text-xs font-ticket tracking-widest uppercase text-paper/40 mt-1">Admin</div>
            </div>

            <nav className="flex-1 space-y-1">
                {NAV.map((item) => {
                    const active = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`block rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                                active
                                    ? "bg-paprika text-paper"
                                    : "text-paper/60 hover:bg-paper/10 hover:text-paper"
                            }`}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="space-y-1 pt-6 border-t border-paper/15">
                <button
                    onClick={signOut}
                    className="w-full text-left rounded-lg px-4 py-3 text-sm text-paper/50 hover:text-paper hover:bg-paper/10 transition-colors"
                >
                    Sign Out
                </button>
                <Link
                    href="/"
                    className="block rounded-lg px-4 py-3 text-sm text-paper/50 hover:text-paper hover:bg-paper/10 transition-colors"
                >
                    ← Back to site
                </Link>
            </div>
        </>
    );

    return (
        <div className="min-h-screen flex flex-col lg:flex-row bg-paper font-body">
            {/* Mobile top bar with hamburger toggle */}
            <div className="lg:hidden sticky top-0 z-40 bg-cocoa px-5 h-16 flex items-center justify-between">
                <div className="font-display text-lg text-paper">
                    Moridam <span className="text-rose">Bakes</span>
                </div>
                <button
                    onClick={() => setMobileOpen(true)}
                    className="h-9 w-9 rounded-full border border-paper/20 grid place-items-center"
                    aria-label="Open admin menu"
                >
                    <Menu size={18} className="text-paper" />
                </button>
            </div>

            {/* Mobile sidebar — slides in as an overlay */}
            <div
                className={`lg:hidden fixed inset-0 z-50 transition-opacity ${
                    mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                }`}
            >
                <div
                    className="absolute inset-0 bg-cocoa/60"
                    onClick={() => setMobileOpen(false)}
                />
                <aside
                    className={`absolute left-0 top-0 h-full w-[260px] bg-cocoa px-6 py-8 flex flex-col overflow-y-auto transition-transform duration-300 ${
                        mobileOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
                >
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="self-end h-9 w-9 rounded-full border border-paper/20 grid place-items-center mb-4"
                        aria-label="Close admin menu"
                    >
                        <X size={16} className="text-paper" />
                    </button>
                    {sidebarContent}
                </aside>
            </div>

            {/* Desktop sidebar — pinned in place, always visible */}
            <aside className="hidden lg:flex w-[260px] shrink-0 bg-cocoa px-6 py-8 flex-col sticky top-0 h-screen overflow-y-auto">
                {sidebarContent}
            </aside>

            {/* Main content */}
            <main className="flex-1 min-w-0">{children}</main>
        </div>
    );
}
