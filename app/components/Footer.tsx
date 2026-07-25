"use client";

import Link from "next/link";
import Image from "next/image";
import { Instagram, Facebook, Twitter, Youtube } from "lucide-react";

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
                            Bringing tasty meals, quality service, and beautiful presentation
                            to your events and doorstep.
                        </p>

                        {/* Social */}
                        <div className="mt-4 flex gap-2">
                            <SocialIcon href="#" label="Instagram" icon={<Instagram className="w-4 h-4" />} />
                            <SocialIcon href="#" label="Facebook" icon={<Facebook className="w-4 h-4" />} />
                            <SocialIcon href="#" label="Twitter" icon={<Twitter className="w-4 h-4" />} />
                            <SocialIcon href="#" label="YouTube" icon={<Youtube className="w-4 h-4" />} />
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
