"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/app/cart/CartProvider";
import { useWishlist } from "@/app/cart/WishlistProvider";

type OptionChoice = { label: string; price: number };

type OptionGroup = {
  name: string;
  type: "single" | "multi";
  required?: boolean;
  choices: OptionChoice[];
};

type Product = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  image: string | null;
  options: OptionGroup[] | null;
};

type Category = { id: string; name: string; slug: string; sort_order: number };

function getImageSrc(image?: string | null) {
  if (!image) return null;
  const s = String(image).trim();
  if (!s) return null;
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (!s.includes("/")) return `/images/${s}`;
  return s.startsWith("/") ? s : `/${s}`;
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

// Your admin panel has two different option builders that save choices in
// two different shapes: plain strings (["Vanilla", "Chocolate"]) from the
// quick builder in the item form, or {label, price} objects from the
// separate Add-ons page. This normalizes either into one consistent shape
// so this page always has a real label + price to work with.
function normalizeOptionGroups(raw: any): OptionGroup[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((g: any) => {
      const name = String(g?.name ?? "").trim();
      const type: "single" | "multi" = g?.type === "multi" ? "multi" : "single";
      const required = Boolean(g?.required);

      let choices: OptionChoice[] = [];
      if (Array.isArray(g?.choices)) {
        if (g.choices.length && typeof g.choices[0] === "object") {
          choices = g.choices
            .map((c: any) => ({ label: String(c?.label ?? "").trim(), price: Number(c?.price ?? 0) }))
            .filter((c: OptionChoice) => c.label);
        } else {
          choices = g.choices
            .map((c: any) => String(c).trim())
            .filter(Boolean)
            .map((label: string) => ({ label, price: 0 }));
        }
      }

      if (!name || choices.length === 0) return null;
      return { name, type, required, choices } as OptionGroup;
    })
    .filter(Boolean) as OptionGroup[];
}

function formatNaira(n: number) {
  return `₦${n.toLocaleString()}`;
}

function calculateAddonsTotal(
    product: Product,
    selected: Record<string, string[]>
) {
  let total = 0;
  for (const group of product.options || []) {
    const picks = selected[group.name] || [];
    for (const label of picks) {
      const found = group.choices?.find((c) => c.label === label);
      if (found) total += Number(found.price || 0);
    }
  }
  return total;
}

function buildSelectedOptionDetails(
    product: Product,
    selected: Record<string, string[]>
) {
  const details: { group: string; label: string; price: number }[] = [];
  for (const group of product.options || []) {
    const picks = selected[group.name] || [];
    for (const label of picks) {
      const found = group.choices?.find((c) => c.label === label);
      details.push({
        group: group.name,
        label,
        price: Number(found?.price || 0),
      });
    }
  }
  return details;
}

/* ✅ PRODUCTION-SAFE STABLE STRINGIFY */
function stableStringify(obj: unknown): string {
  if (obj === null || obj === undefined) return "";

  if (Array.isArray(obj)) {
    return `[${obj.map(stableStringify).join(",")}]`;
  }

  if (typeof obj === "object") {
    const record = obj as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys
        .map((k) => `"${k}":${stableStringify(record[k])}`)
        .join(",")}}`;
  }

  return JSON.stringify(obj);
}

function makeLineId(
    productId: string,
    selectedOptions?: Record<string, string[]>
) {
  const base = stableStringify(selectedOptions || {});
  return `${productId}__${base}`;
}

export default function ProductClient({
  id,
  initialProduct = null,
  initialCategories = [],
}: {
  id: string;
  initialProduct?: Product | null;
  initialCategories?: Category[];
}) {
  const { add } = useCart();
  const { toggle, has } = useWishlist();

  // The server hands over the product with the page, so the photo and details
  // are there straight away. The fetches below only run as a fallback.
  const [product, setProduct] = useState<Product | null>(() =>
    initialProduct ? { ...initialProduct, options: normalizeOptionGroups(initialProduct.options) } : null
  );
  const [imgSrc, setImgSrc] = useState<string | null>(() =>
    initialProduct ? getImageSrc(initialProduct.image) : null
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [loading, setLoading] = useState(!initialProduct);
  const [err, setErr] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>(initialCategories);

  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    if (initialProduct) {
      normalizeOptionGroups(initialProduct.options).forEach((g) => (init[g.name] = []));
    }
    return init;
  });
  const [optError, setOptError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (initialCategories.length > 0) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        const data = await safeJson(res);
        if (alive && Array.isArray(data)) setCategories(data as Category[]);
      } catch {
        // category badge falls back to the raw category text below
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

  useEffect(() => {
    if (initialProduct && initialProduct.id === id) return;
    let alive = true;

    (async () => {
      if (!id) {
        setErr("Missing product id");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErr(null);

      try {
        const res = await fetch(`/api/menu/${id}`, { cache: "no-store" });
        const data = await safeJson(res);

        if (!res.ok) {
          if (!alive) return;
          setErr((data as any)?.error || "Failed to load product");
          setProduct(null);
          return;
        }

        if (!alive) return;

        const p = data as Product;
        const fixed: Product = {
          ...p,
          options: normalizeOptionGroups(p.options),
        };

        setProduct(fixed);
        setImgSrc(getImageSrc(fixed.image));
        setImgFailed(false);

        const initial: Record<string, string[]> = {};
        (fixed.options || []).forEach((g) => (initial[g.name] = []));
        setSelected(initial);
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message || "Failed to load product");
        setProduct(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [id]);

  // Special case: the number of flavors a customer can pick depends on how
  // many layers they chose (1 layer → 1 flavor, 2 layers → 2 flavors, etc).
  // Matched by group name since this is a one-off business rule, not a
  // generic feature of the option-group system.
  function getMaxFlavors(selectedState: Record<string, string[]>) {
    const layerChoice = (selectedState["Layers"] || [])[0] || "";
    const match = layerChoice.match(/\d+/);
    return match ? Number(match[0]) : 1;
  }

  function toggleChoice(group: OptionGroup, label: string) {
    setOptError(null);

    setSelected((prev) => {
      const current = prev[group.name] || [];

      if (group.type === "single") {
        const next = { ...prev, [group.name]: current[0] === label ? [] : [label] };

        // If Layers just changed, trim any flavor picks that now exceed
        // the new limit (e.g. going from 3 layers down to 1).
        if (group.name === "Layers") {
          const max = getMaxFlavors(next);
          const flavors = next["Flavor"] || [];
          if (flavors.length > max) {
            next["Flavor"] = flavors.slice(0, max);
          }
        }

        return next;
      }

      if (current.includes(label)) {
        return { ...prev, [group.name]: current.filter((x) => x !== label) };
      }

      if (group.name === "Flavor") {
        const max = getMaxFlavors(prev);
        if (current.length >= max) {
          setOptError(
            max === 1
              ? "Select a layer size above to choose more than 1 flavor."
              : `You can pick up to ${max} flavor${max > 1 ? "s" : ""} for that many layers.`
          );
          return prev;
        }
      }

      return { ...prev, [group.name]: [...current, label] };
    });
  }

  function validateRequired(p: Product) {
    for (const g of p.options || []) {
      if (g.required) {
        const picked = selected[g.name] || [];
        if (picked.length === 0) return `Please select ${g.name}.`;
      }
    }
    return null;
  }

  const addonsTotal = useMemo(() => {
    if (!product) return 0;
    return calculateAddonsTotal(product, selected);
  }, [product, selected]);

  const basePrice = Number(product?.price || 0);
  const totalPrice = basePrice + addonsTotal;

  if (loading) {
    return (
        <div className="bg-paper min-h-screen pt-24 pb-12 font-body">
          <div className="max-w-[1120px] mx-auto px-5 text-cocoa/50">
            Loading…
          </div>
        </div>
    );
  }

  if (err || !product) {
    return (
        <div className="bg-paper min-h-screen pt-24 pb-12 font-body">
          <div className="max-w-[1120px] mx-auto px-5">
            <p className="text-paprika-dark font-semibold">
              {err || "Product not found"}
            </p>
            <Link href="/menu" className="text-paprika-dark underline mt-3 inline-block hover:text-paprika">
              Back to menu
            </Link>
          </div>
        </div>
    );
  }

  const showImage = imgSrc && !imgFailed;

  return (
      <div className="bg-paper min-h-screen pt-8 pb-16 font-body">
        <div className="max-w-[1120px] mx-auto px-5">
          <Link
              href="/menu"
              className="inline-flex items-center gap-2 text-sm font-medium text-cocoa/70 hover:text-paprika transition-colors"
          >
            ← Back to menu
          </Link>

          <div className="mt-6 ticket-edge border border-cocoa/15 overflow-hidden">
            <div className="grid lg:grid-cols-2 gap-0 items-stretch">
              {/* Image */}
              <div className="bg-butter/60 relative">
                <div className="relative h-[320px] sm:h-[420px] lg:h-full lg:min-h-[520px] w-full">
                  {showImage ? (
                    <Image
                        src={imgSrc!}
                        alt={product.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        // photos hosted somewhere other than Supabase still show, just not resized
                        unoptimized={/^https?:\/\//.test(imgSrc!) && !/^https:\/\/([^/]+\.)?(supabase\.co|images\.unsplash\.com)\//.test(imgSrc!)}
                        className="object-cover"
                        onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-crust/40 gap-2">
                      <img src="/moridam.png" alt="Moridam Bakes" className="w-14 h-14 opacity-40" />
                      <span className="font-display italic text-sm">Photo coming soon</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="p-6 sm:p-10 flex flex-col border-t lg:border-t-0 lg:border-l border-dashed border-cocoa/20">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-2">
                    {categoryName(product.category)}
                  </p>
                  <button
                    onClick={() =>
                      toggle({
                        id: product.id,
                        title: product.title,
                        price: basePrice,
                        image: getImageSrc(product.image) ?? "",
                        category: product.category,
                      })
                    }
                    className={`h-10 w-10 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                      has(product.id)
                        ? "bg-paprika text-paper border-paprika"
                        : "border-cocoa/20 text-cocoa/50 hover:border-paprika hover:text-paprika"
                    }`}
                    aria-label={has(product.id) ? "Remove from wishlist" : "Save to wishlist"}
                  >
                    ♥
                  </button>
                </div>
                <h1 className="text-3xl sm:text-4xl font-display font-semibold text-cocoa leading-tight">
                  {product.title}
                </h1>
                {product.description && (
                  <p className="mt-3 text-cocoa/70 leading-relaxed">
                    {product.description}
                  </p>
                )}

                {/* Option groups */}
                {(product.options || []).length > 0 && (
                  <div className="mt-8 space-y-6">
                    {product.options!.map((group) => (
                      <div key={group.name}>
                        <p className="font-display font-semibold text-cocoa mb-3">
                          {group.name}
                          {group.required && <span className="text-paprika"> *</span>}
                          {group.name === "Flavor" && (
                            <span className="ml-2 font-body font-normal text-xs text-cocoa/50">
                              (pick up to {getMaxFlavors(selected)})
                            </span>
                          )}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {group.choices.map((choice) => {
                            const isSelected = (selected[group.name] || []).includes(choice.label);
                            return (
                              <button
                                key={choice.label}
                                type="button"
                                onClick={() => toggleChoice(group, choice.label)}
                                className={`h-10 px-4 rounded-full border text-sm font-medium transition-colors ${
                                  isSelected
                                    ? "bg-paprika text-paper border-paprika"
                                    : "border-cocoa/20 text-cocoa hover:border-paprika"
                                }`}
                              >
                                {choice.label}
                                {choice.price > 0 && (
                                  <span className={isSelected ? "text-paper/80" : "text-cocoa/50"}>
                                    {" "}+{formatNaira(choice.price)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {optError && (
                  <p className="mt-4 text-sm text-paprika-dark">{optError}</p>
                )}

                {/* Price breakdown */}
                <div className="mt-8 pt-6 border-t border-dashed border-cocoa/20 space-y-2 font-ticket text-sm">
                  <div className="flex justify-between text-cocoa/70">
                    <span>Base price</span>
                    <span>{formatNaira(basePrice)}</span>
                  </div>
                  {addonsTotal > 0 && (
                    <div className="flex justify-between text-cocoa/70">
                      <span>Add-ons</span>
                      <span>{formatNaira(addonsTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-display font-semibold text-cocoa pt-2 border-t border-cocoa/10">
                    <span>Total</span>
                    <span className="text-paprika-dark">{formatNaira(totalPrice)}</span>
                  </div>
                </div>

                <button
                    type="button"
                    className={`mt-8 w-full h-12 rounded-full font-medium transition-colors ${
                      added ? "bg-stamp text-paper" : "bg-cocoa text-paper hover:bg-paprika"
                    }`}
                    onClick={() => {
                      setOptError(null);
                      const msg = validateRequired(product);
                      if (msg) return setOptError(msg);

                      const selectedOptionDetails =
                          buildSelectedOptionDetails(product, selected);
                      const lineId = makeLineId(product.id, selected);

                      add({
                        lineId,
                        id: product.id,
                        title: product.title,
                        category: product.category,
                        description: product.description ?? "",
                        image: getImageSrc(product.image) ?? "",
                        selectedOptions: selected,
                        selectedOptionDetails,
                        basePrice,
                        addonsTotal,
                        price: totalPrice,
                      });

                      setAdded(true);
                      setTimeout(() => setAdded(false), 1500);
                    }}
                >
                  {added ? "Added to cart ✓" : "Add to cart"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
