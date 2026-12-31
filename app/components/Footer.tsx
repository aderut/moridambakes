"use client";

import Link from "next/link";
import Image from "next/image";
import { Instagram, Facebook } from "lucide-react";

function TiktokIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path d="M16.6 5.82c-.98-.86-1.6-2.1-1.6-3.5h-3.2v13.3c0 1.5-1.22 2.72-2.72 2.72a2.72 2.72 0 0 1 0-5.44c.28 0 .55.04.8.12V9.68a5.9 5.9 0 0 0-.8-.06 5.92 5.92 0 1 0 5.92 5.92V8.4a7.06 7.06 0 0 0 4.12 1.32V6.53a4.8 4.8 0 0 1-2.52-.71Z" />
        </svg>
    );
}

export default function Footer() {
    return (
        <footer className="bg-cocoa">
            <div className="max-w-[1120px] mx-auto px-5 py-12">

            {/* 3 COLUMNS */}
                <div className="grid gap-8 md:grid-cols-3">
                    {/* Brand */}
                    <div>
                        <div className="flex items-center gap-3">
                            <Image src="/moridam.png" alt="Moridam Bakes" width={36} height={36} className="rounded-full" />

                            <div className="text-paper font-display font-semibold text-lg">
                                Moridam Bakes
                            </div>
                        </div>

                        <p className="mt-3 text-sm leading-6 max-w-[320px] text-paper/70">
                            I bake cakes and small chops for your events and doorstep.
                        </p>

                        {/* Social */}
                        <div className="mt-4 flex gap-2">
                            <SocialIcon href="#" label="Instagram" icon={<Instagram className="w-4 h-4" />} />
                            <SocialIcon href="#" label="Facebook" icon={<Facebook className="w-4 h-4" />} />
                            <SocialIcon href="#" label="TikTok" icon={<TiktokIcon />} />
                        </div>
                    </div>

                    {/* Pages */}
                    <div>
                        <div className="font-ticket text-xs uppercase tracking-widest text-rose mb-3">Pages</div>
                        <ul className="space-y-2 text-sm">
                            <FooterLink href="/" label="Home" />
                            <FooterLink href="/about" label="About" />
                            <FooterLink href="/menu" label="Menu" />
                            <FooterLink href="/blog" label="Blog" />
                            <FooterLink href="/contact" label="Contact" />
                        </ul>
                    </div>

                    {/* Utility Pages */}
                    <div>
                        <div className="font-ticket text-xs uppercase tracking-widest text-rose mb-3">Utility Pages</div>
                        <ul className="space-y-2 text-sm">
                            <FooterLink href="/services" label="Services" />
                            <FooterLink href="/reservation" label="Reservation" />
                            <FooterLink href="/cart" label="Cart" />
                            <FooterLink href="/menu" label="Order Now" />
                            <FooterLink href="/reviews" label="Leave a Review" />
                            <FooterLink href="/contact" label="Support" />
                        </ul>
                    </div>
                </div>

                {/* Bottom line */}
                <div className="mt-6 pt-4 text-center text-xs border-t border-paper/10 text-paper/50">
                    © {new Date().getFullYear()} Moridam Bakes. All Rights Reserved.
                </div>
            </div>
        </footer>
    );
}

/* ---------- helpers ---------- */

function FooterLink({ href, label }: { href: string; label: string }) {
    return (
        <li>
            <Link href={href} className="text-paper/70 hover:text-rose transition-colors">
                {label}
            </Link>
        </li>
    );
}

function SocialIcon({
                        href,
                        label,
                        icon,
                    }: {
    href: string;
    label: string;
    icon: React.ReactNode;
}) {
    return (
        <Link
            href={href}
            aria-label={label}
            className="h-9 w-9 rounded-full grid place-items-center bg-paper/10 text-paper hover:bg-rose hover:text-cocoa transition-colors"
        >
            {icon}
        </Link>
    );
}
