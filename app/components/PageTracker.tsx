"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Counts visitors for the admin dashboard. It stores a random id in the
// visitor's own browser (no names, no personal data) so the same person
// opening five pages counts as one visitor.
//
// It deliberately does NOT count:
//  - admin pages (and any browser that has opened the admin panel, so
//    your own visits don't inflate the numbers)
//  - localhost / local testing

function getVisitorId(): string | null {
  try {
    let id = localStorage.getItem("mb_vid");
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("mb_vid", id);
    }
    return id;
  } catch {
    return null;
  }
}

export default function PageTracker() {
  const pathname = usePathname();
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;

    try {
      if (pathname.startsWith("/admin")) {
        localStorage.setItem("mb_skip_tracking", "1");
        return;
      }
      if (localStorage.getItem("mb_skip_tracking") === "1") return;
    } catch {
      // storage blocked — carry on, worst case this visit is counted
    }

    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") return;

    if (lastSent.current === pathname) return;
    lastSent.current = pathname;

    const visitorId = getVisitorId();
    if (!visitorId) return;

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId, path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
