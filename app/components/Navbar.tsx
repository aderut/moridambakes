"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, ShoppingBag, Heart, Search } from "lucide-react";
import { useCart } from "@/app/cart/CartProvider";
import { useWishlist } from "@/app/cart/WishlistProvider";
import CartDrawer from "@/app/components/CartDrawer";

const links = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/menu", label: "Menu" },
    { href: "/cake-inquiry", label: "Custom Cake" },
    { href: "/contact", label: "Contact" },
    { href: "/wishlist", label: "Wishlist" },
];

export default function Navbar() {
    const { count } = useCart();
    const { count: wishCount } = useWishlist();
    const [open, setOpen] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");
    const router = useRouter();

    function submitSearch(e: React.FormEvent) {
        e.preventDefault();
        if (!query.trim()) return;
        router.push(`/menu?q=${encodeURIComponent(query.trim())}`);
        setSearchOpen(false);
        setQuery("");
    }

    return (
        <>
        <header className="sticky top-0 z-50 border-b border-cocoa/10 bg-paper/95 backdrop-blur">
            <div className="max-w-[1120px] mx-auto pl-5 pr-3 sm:pr-2 py-4 flex items-center justify-between">
                {/* Logo + Brand */}
                <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
                    <Image src="/moridam.png" alt="Moridam Bakes" width={38} height={38} priority className="rounded-full" />
                </Link>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-cocoa/70 font-body">
                    {links.filter((l) => l.label !== "Wishlist").map((l) => (
                        <Link key={l.href} href={l.href} className="hover:text-paprika transition-colors">
                            {l.label}
                        </Link>
                    ))}
                </nav>

                {/* Right actions */}
                <div className="flex items-center gap-2 sm:gap-3">
                    {searchOpen ? (
                        <form onSubmit={submitSearch} className="flex items-center">
                            <input
                                autoFocus
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onBlur={() => !query && setSearchOpen(false)}
                                placeholder="Search the menu…"
                                className="h-10 w-36 sm:w-48 px-3.5 rounded-full border border-cocoa/20 bg-paper text-sm outline-none focus:border-paprika"
                            />
                        </form>
                    ) : (
                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                setSearchOpen(true);
                            }}
                            className="h-10 w-10 rounded-full border border-cocoa/20 grid place-items-center hover:border-paprika hover:text-paprika transition-colors"
                            aria-label="Search the menu"
                        >
                            <Search size={18} className="text-cocoa" />
                        </button>
                    )}

                    {/* Wishlist */}
                    <Link
                        href="/wishlist"
                        className="relative h-10 w-10 rounded-full border border-cocoa/20 grid place-items-center hover:border-paprika hover:text-paprika transition-colors"
                        aria-label="Wishlist"
                        onClick={() => setOpen(false)}
                    >
                        <Heart size={18} className="text-cocoa" />
                        {wishCount > 0 && (
                            <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-paprika text-paper text-[11px] font-ticket font-bold grid place-items-center">
                {wishCount}
              </span>
                        )}
                    </Link>

                    {/* Cart — opens drawer */}
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            setCartOpen(true);
                        }}
                        className="relative h-10 w-10 rounded-full border border-cocoa/20 grid place-items-center hover:border-paprika hover:text-paprika transition-colors"
                        aria-label="Cart"
                    >
                        <ShoppingBag size={18} className="text-cocoa" />
                        {count > 0 && (
                            <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-paprika text-paper text-[11px] font-ticket font-bold grid place-items-center">
                {count}
              </span>
                        )}
                    </button>

                    {/* Mobile menu button */}
                    <button
                        type="button"
                        className="md:hidden h-10 w-10 rounded-full border border-cocoa/20 grid place-items-center hover:border-paprika hover:text-paprika transition-colors"
                        aria-label="Open menu"
                        onClick={() => setOpen((v) => !v)}
                    >
                        {open ? <X size={20} className="text-cocoa" /> : <Menu size={20} className="text-cocoa" />}
                    </button>
                </div>
            </div>
        </header>

        {/* Mobile full-screen overlay menu */}
        <div
            className={`md:hidden fixed inset-0 top-0 bg-cocoa z-40 transition-all duration-300 flex flex-col ${
                open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
        >
            <div className="flex items-center justify-between px-5 py-4 border-b border-paper/10">
                <span className="font-display text-xl text-paper">Moridam Bakes</span>
                <button
                    type="button"
                    className="h-10 w-10 rounded-full border border-paper/20 grid place-items-center"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                >
                    <X size={20} className="text-paper" />
                </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-6 py-6">
                {links.map((l, i) => (
                    <Link
                        key={l.href}
                        href={l.href}
                        className="block py-4 font-display text-3xl text-paper hover:text-rose transition-colors border-b border-paper/10"
                        onClick={() => setOpen(false)}
                        style={{ animationDelay: `${i * 40}ms` }}
                    >
                        {l.label}
                    </Link>
                ))}
            </nav>

            <div className="px-6 py-6 border-t border-paper/10">
                <Link
                    href="/menu"
                    className="block h-12 rounded-full bg-paprika text-paper leading-[3rem] text-center font-semibold hover:bg-paprika-dark transition-colors"
                    onClick={() => setOpen(false)}
                >
                    Place an Order
                </Link>
            </div>
        </div>

        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        </>
    );
}
