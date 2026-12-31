"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/app/cart/CartProvider";
import { useWishlist } from "@/app/cart/WishlistProvider";

const CREAM = "#E4EFFC";
const INK = "#2E3A55";

type DbMenuItem = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  image: string | null;
};

type MenuItem = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  image?: string;
};

type Category = { id: string; name: string; slug: string; sort_order: number };

async function safeJsonCategories(res: Response) {
  const text = await res.text();
  if (!text) return [];
  try {
    const data = JSON.parse(text);
    return Array.isArray(data) ? (data as Category[]) : [];
  } catch {
    return [];
  }
}

// Items saved before categories were admin-manageable may still carry an
// old free-text value like "cake" or "valentine" — fold those into the
// "cakes" slug so they keep matching the real category. Anything else is
// already a real category slug and passes through unchanged.
function normalizeCategory(rawCategory: string): string {
  const raw = String(rawCategory || "").toLowerCase().trim();
  if (raw === "cake" || raw.includes("valentine")) return "cakes";
  return raw || "cakes";
}

function toMenuItem(d: DbMenuItem): MenuItem {
  return {
    id: d.id,
    title: d.title,
    description: d.description ?? "",
    price: Number(d.price ?? 0),
    category: normalizeCategory(d.category),
    image: d.image ?? undefined,
  };
}

async function safeJson(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

export default function MenuClient({
  initialItems,
  initialCategories,
}: {
  initialItems: DbMenuItem[];
  initialCategories: Category[];
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
      <MenuPageInner initialItems={initialItems} initialCategories={initialCategories} />
    </Suspense>
  );
}

function MenuPageInner({
  initialItems,
  initialCategories,
}: {
  initialItems: DbMenuItem[];
  initialCategories: Category[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toggle, has } = useWishlist();
  const { add } = useCart(); // kept

  const [items, setItems] = useState<MenuItem[]>(() => initialItems.map(toMenuItem));
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [active, setActive] = useState<string>(() => searchParams.get("category") ?? "all");
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [loading, setLoading] = useState(initialItems.length === 0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const tabs = useMemo(
    () => [{ label: "All", value: "all" }, ...categories.map((c) => ({ label: c.name, value: c.slug }))],
    [categories]
  );

  useEffect(() => {
    // The server already put the menu in the page — only fetch if it came empty
    if (initialItems.length > 0) return;
    let alive = true;

    (async () => {
      try {
        const [menuRes, categoriesRes] = await Promise.all([
          fetch("/api/menu", { cache: "no-store" }),
          fetch("/api/categories", { cache: "no-store" }),
        ]);
        const data = await safeJson(menuRes);

        if (!menuRes.ok) {
          if (!alive) return;
          setLoadError((data as any)?.error || "Failed to load menu");
          return;
        }

        const list = Array.isArray(data) ? (data as DbMenuItem[]) : [];
        if (!alive) return;
        setItems(list.map(toMenuItem));
        setCategories(await safeJsonCategories(categoriesRes));
      } catch (e: any) {
        if (!alive) return;
        setLoadError(e?.message || "Failed to load menu");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  function categoryName(slug: string) {
    const match = categories.find((c) => c.slug === slug);
    if (match) return match.name;
    return slug
      .split(/[-_]/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
  }

  const filtered = useMemo(() => {
    let list = active === "all" ? items : items.filter((i) => i.category === active);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (i) => i.title.toLowerCase().includes(q) || (i.description ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [items, active, query]);

  return (
    <div className="bg-[var(--bg)] min-h-screen pt-16 md:pt-20 pb-12 overflow-x-visible">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-5">
        {/* Title */}
        <h1 className="mt-4 text-2xl sm:text-3xl md:text-4xl font-display font-semibold text-[var(--ink)]">
          Featured favorites
        </h1>

        {query && (
          <div className="mt-3 flex items-center gap-2 text-sm text-cocoa/70">
            <span>Searching for <b className="text-cocoa">&ldquo;{query}&rdquo;</b></span>
            <button
              onClick={() => setQuery("")}
              className="text-paprika-dark hover:text-paprika underline underline-offset-2"
            >
              Clear
            </button>
          </div>
        )}

        {/* ✅ REAL horizontal category scroller */}
        <div className="mt-6 -mx-4 sm:mx-0">
          <div
            className="
              flex flex-nowrap gap-3
              px-4 sm:px-0
              overflow-x-auto
              max-w-full
              pb-3
              [-webkit-overflow-scrolling:touch]
            "
          >
            {tabs.map((t) => {
              const on = t.value === active;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setActive(t.value)}
                  className={`shrink-0 h-10 px-4 rounded-xl text-sm font-semibold border transition whitespace-nowrap ${
                    on
                      ? "border-transparent"
                      : "border-[var(--line)] bg-paper hover:bg-butter/40"
                  }`}
                  style={on ? { backgroundColor: INK, color: "white" } : {}}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid */}
        {!loading && !loadError && (
          <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {filtered.map((item, idx) => {
              const saved = has(item.id);
              return (
                <div
                  key={item.id}
                  className="ticket-edge border border-cocoa/15 overflow-hidden flex flex-col"
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] bg-butter/60">
                    <Link href={`/product/${item.id}`} className="absolute inset-0 block">
                      {item.image ? (
                        <Image src={item.image} alt={item.title} fill priority={idx < 4} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover" />
                      ) : (
                        <div className="absolute inset-0 grid place-items-center text-cocoa/40 text-sm">
                          No image
                        </div>
                      )}
                    </Link>
                    <span className="absolute top-3 left-3 bg-paper/90 text-paprika-dark text-[11px] font-ticket uppercase tracking-wide px-2.5 py-1 rounded-full pointer-events-none">
                      {categoryName(item.category)}
                    </span>
                    <button
                      onClick={() =>
                        toggle({
                          id: item.id,
                          title: item.title,
                          price: item.price,
                          image: item.image ?? "",
                          category: item.category,
                        })
                      }
                      className={`absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center transition-colors ${
                        saved ? "bg-paprika text-paper" : "bg-paper/90 text-cocoa/50 hover:text-paprika"
                      }`}
                      aria-label={saved ? `Remove ${item.title} from wishlist` : `Save ${item.title} to wishlist`}
                    >
                      ♥
                    </button>
                  </div>

                  {/* Content */}
                  <div className="p-4 flex flex-col flex-1">
                    <div className="font-display font-semibold text-cocoa line-clamp-2">
                      {item.title}
                    </div>
                    <div className="mt-1.5 font-ticket text-sm text-paprika-dark">
                      ₦{item.price.toLocaleString()}
                    </div>

                    <button
                      onClick={() => router.push(`/product/${item.id}`)}
                      className="mt-3 h-10 rounded-full bg-cocoa text-paper text-sm font-medium hover:bg-paprika transition-colors"
                    >
                      View & Order
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {loadError && (
          <div className="mt-10 text-center text-paprika-dark font-semibold">
            {loadError}
          </div>
        )}
      </div>
    </div>
  );
}  