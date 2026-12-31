import "./globals.css";
import type { Metadata } from "next";
import { Fraunces, Work_Sans, Space_Mono } from "next/font/google";
import SiteChrome from "@/app/components/SiteChrome";
import PageTracker from "@/app/components/PageTracker";
import { CartProvider } from "@/app/cart/CartProvider";
import { WishlistProvider } from "@/app/cart/WishlistProvider";

export const metadata: Metadata = {
    title: "Moridam Bakes — Cakes & Small Chops",
    description: "Freshly baked cakes and small chops, made to order. Order online for pickup or delivery.",
};

const fraunces = Fraunces({
    subsets: ["latin"],
    variable: "--font-fraunces",
    weight: ["400", "500", "600", "700"],
    style: ["normal", "italic"],
});

const workSans = Work_Sans({
    subsets: ["latin"],
    variable: "--font-work-sans",
    weight: ["400", "500", "600"],
});

const spaceMono = Space_Mono({
    subsets: ["latin"],
    variable: "--font-space-mono",
    weight: ["400", "700"],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${fraunces.variable} ${workSans.variable} ${spaceMono.variable}`}>
        <body className="flex min-h-screen flex-col font-body">
        <PageTracker />
        <CartProvider>
        <WishlistProvider>

            <SiteChrome>{children}</SiteChrome>
        </WishlistProvider>
        </CartProvider>
        </body>
        </html>
    );
}
