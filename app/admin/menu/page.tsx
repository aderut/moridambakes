"use client";

import { compressImage } from "@/app/lib/compressImage";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";

/** ================= TYPES ================= */
type Choice = { label: string; price: number };

type Category = { id: string; name: string; slug: string; sort_order: number };

type OptionGroup = {
  name: string;
  type: "single" | "multi";
  required: boolean;
  choices: Choice[];
};

type DbMenuItem = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  image: string | null;
  options: any | null; // jsonb
  created_at?: string;
};

type MenuItem = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  options: OptionGroup[] | null;
};

/** ================= OPTIONS HELPERS ================= */
function safeJsonParseOptions(raw: any): OptionGroup[] {
  if (!raw) return [];
  const asArray = Array.isArray(raw) ? raw : [raw];

  return asArray
    .map((g: any) => {
      const name = String(g?.name ?? "").trim();
      const type = g?.type === "multi" ? "multi" : "single";
      const required = Boolean(g?.required);

      // ✅ Choices can come in two shapes depending on which editor last
      // saved them: plain strings (["Vanilla"]) or priced objects
      // ([{label:"Vanilla", price:1000}]). Normalize both into the same
      // shape here so neither editor ever corrupts the other's data.
      let choices: Choice[] = [];
      if (Array.isArray(g?.choices)) {
        if (g.choices.length && typeof g.choices[0] === "object" && g.choices[0] !== null) {
          choices = g.choices
            .map((c: any) => ({ label: String(c?.label ?? "").trim(), price: Number(c?.price ?? 0) }))
            .filter((c: Choice) => c.label);
        } else {
          choices = g.choices
            .map((c: any) => String(c).trim())
            .filter(Boolean)
            .map((label: string) => ({ label, price: 0 }));
        }
      } else if (typeof g?.choices === "string") {
        choices = g.choices
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean)
          .map((label: string) => ({ label, price: 0 }));
      }

      if (!name || choices.length === 0) return null;
      return { name, type, required, choices } as OptionGroup;
    })
    .filter(Boolean) as OptionGroup[];
}

// Items saved before categories were admin-manageable may still have an
// old free-text value like "cake" or "valentine" — fold those into the
// "cakes" slug so they keep matching correctly. Anything else is already
// a real category slug and is passed through as-is.
function normalizeCategory(rawCategory: string): string {
  const raw = String(rawCategory || "").toLowerCase().trim();
  if (raw === "cake" || raw.includes("valentine")) return "cakes";
  return raw || "cakes";
}

function toMenuItem(d: DbMenuItem): MenuItem {
  return {
    id: String(d.id),
    title: String(d.title),
    description: d.description ?? "",
    price: Number(d.price ?? 0),
    category: normalizeCategory(d.category),
    image: d.image ?? undefined,
    options: d.options ? safeJsonParseOptions(d.options) : null,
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

function badId(id: unknown) {
  const s = String(id ?? "");
  return !s || s === "undefined" || s === "null";
}

/** ================= SUPABASE STORAGE UPLOAD =================
 *  ✅ Bucket name: menu_images
 *  ✅ Path: menu/<random>.jpg
 *  ✅ Returns public URL saved into `image`
 */
async function uploadMenuImage(originalFile: File) {
  // Shrink phone photos first so the site loads fast
  const file = await compressImage(originalFile);
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeName = `${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
  const path = `menu/${safeName}`;

  const { data, error } = await supabase.storage
    .from("menu_images")
    .upload(path, file, {
      upsert: false,
      contentType: file.type || undefined,
      cacheControl: "31536000", // file names are unique, so browsers can keep these a year
    });

  if (error) throw error;

  const { data: pub } = supabase.storage.from("menu_images").getPublicUrl(data.path);

  return pub.publicUrl;
}

/** ================= PAGE ================= */
export default function AdminMenuPage() {
  const router = useRouter();

  const [items, setItems] = useState<MenuItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState<number>(0);
  const [category, setCategory] = useState<string>("cakes");
  const [image, setImage] = useState("");

  // ✅ Categories — admin-manageable, fetched from /api/admin/categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);

  // ✅ NEW: upload state
  const [uploading, setUploading] = useState(false);

  // ✅ Options state
  const [options, setOptions] = useState<OptionGroup[]>([]);

  // Add-group UI state
  const [ogName, setOgName] = useState("");
  const [ogType, setOgType] = useState<"single" | "multi">("single");
  const [ogRequired, setOgRequired] = useState(false);
  const [ogChoicesText, setOgChoicesText] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editing = useMemo(() => items.find((i) => i.id === editingId) ?? null, [items, editingId]);

  function categoryName(slug: string) {
    const match = categories.find((c) => c.slug === slug);
    if (match) return match.name;
    // Fallback for an old item whose category no longer matches any
    // category row — show something readable rather than a raw slug.
    return slug
      .split(/[-_]/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
  }

  async function refresh() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/menu", { cache: "no-store" });
      const data = await safeJson(res);

      if (!res.ok) {
        if (res.status === 401) router.replace("/admin/login");
        throw new Error((data as any)?.error || "Failed to load menu");
      }

      const list = Array.isArray(data) ? (data as DbMenuItem[]) : [];
      setItems(list.map(toMenuItem));
    } catch (e: any) {
      setError(e?.message || "Failed to load menu");
    } finally {
      setLoading(false);
    }
  }

  async function refreshCategories() {
    setCategoriesLoading(true);
    setCategoriesError(null);

    try {
      const res = await fetch("/api/admin/categories", { cache: "no-store" });
      const data = await safeJson(res);

      if (!res.ok) {
        if (res.status === 401) router.replace("/admin/login");
        throw new Error((data as any)?.error || "Failed to load categories");
      }

      const list = Array.isArray(data) ? (data as Category[]) : [];
      setCategories(list);

      // If the currently-selected category (or the default "cakes") no
      // longer exists, fall back to whatever is actually available so the
      // form never silently submits a dangling category.
      if (list.length > 0 && !list.some((c) => c.slug === category)) {
        setCategory(list[0].slug);
      }
    } catch (e: any) {
      setCategoriesError(e?.message || "Failed to load categories");
    } finally {
      setCategoriesLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    refreshCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addCategory() {
    const name = newCategoryName.trim();
    if (!name) {
      setCategoriesError("Category name is required.");
      return;
    }

    setAddingCategory(true);
    setCategoriesError(null);

    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await safeJson(res);

      if (!res.ok) {
        if (res.status === 401) router.replace("/admin/login");
        throw new Error((data as any)?.error || "Failed to add category");
      }

      const created = data as Category;
      setCategories((prev) => [...prev, created].sort((a, b) => a.sort_order - b.sort_order));
      setCategory(created.slug);
      setNewCategoryName("");
      setShowAddCategory(false);
    } catch (e: any) {
      setCategoriesError(e?.message || "Failed to add category");
    } finally {
      setAddingCategory(false);
    }
  }

  async function deleteCategory(c: Category) {
    if (!confirm(`Delete the "${c.name}" category?`)) return;

    setDeletingCategoryId(c.id);
    setCategoriesError(null);

    try {
      const res = await fetch(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      const data = await safeJson(res);

      if (!res.ok) {
        if (res.status === 401) router.replace("/admin/login");
        throw new Error((data as any)?.error || "Failed to delete category");
      }

      setCategories((prev) => prev.filter((x) => x.id !== c.id));
    } catch (e: any) {
      setCategoriesError(e?.message || "Failed to delete category");
    } finally {
      setDeletingCategoryId(null);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDesc("");
    setPrice(0);
    setCategory(categories[0]?.slug ?? "cakes");
    setImage("");
    setOptions([]);

    setOgName("");
    setOgType("single");
    setOgRequired(false);
    setOgChoicesText("");
  }

  function startEdit(i: MenuItem) {
    setEditingId(i.id);
    setTitle(i.title);
    setDesc(i.description);
    setPrice(i.price);
    setCategory(i.category);
    setImage(i.image ?? "");
    setOptions(i.options ?? []);

    setOgName("");
    setOgType("single");
    setOgRequired(false);
    setOgChoicesText("");
  }

  function addOptionGroup() {
    const name = ogName.trim();
    const choices: Choice[] = ogChoicesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({ label, price: 0 }));

    if (!name) {
      setError("Option Group name is required.");
      return;
    }
    if (choices.length === 0) {
      setError("Please enter at least one choice (comma separated).");
      return;
    }

    setError(null);
    setOptions((prev) => [...prev, { name, type: ogType, required: ogRequired, choices }]);

    setOgName("");
    setOgType("single");
    setOgRequired(false);
    setOgChoicesText("");
  }

  function removeGroup(idx: number) {
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateGroup(idx: number, patch: Partial<OptionGroup>) {
    setOptions((prev) => prev.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  }

  async function save() {
    setError(null);

    if (!title.trim() || !desc.trim()) {
      setError("Title and description are required.");
      return;
    }

    const safePrice = Number(price);
    if (!Number.isFinite(safePrice) || safePrice < 0) {
      setError("Price must be a valid number.");
      return;
    }

    if (editingId && badId(editingId)) {
      setError("Invalid item id. Refresh the page and try again.");
      return;
    }

    const cleanOptions = options
      .map((g) => ({
        name: String(g.name ?? "").trim(),
        type: g.type === "multi" ? "multi" : "single",
        required: Boolean(g.required),
        choices: Array.isArray(g.choices)
          ? g.choices
              .map((c: any) =>
                typeof c === "object" && c !== null
                  ? { label: String(c.label ?? "").trim(), price: Number(c.price ?? 0) }
                  : { label: String(c).trim(), price: 0 }
              )
              .filter((c) => c.label)
          : [],
      }))
      .filter((g) => g.name && g.choices.length > 0);

    const payload = {
      title: title.trim(),
      description: desc.trim(),
      price: safePrice,
      category,
      image: image.trim() ? image.trim() : null,
      options: cleanOptions.length ? cleanOptions : null,
    };

    setSaving(true);

    try {
      const res = await fetch(editingId ? `/api/menu/${editingId}` : "/api/menu", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await safeJson(res);
      if (!res.ok) {
        if (res.status === 401) router.replace("/admin/login");
        throw new Error((data as any)?.error || "Save failed");
      }

      await refresh();
      resetForm();
    } catch (e: any) {
      setError(e?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function removeItem(id: string) {
    setError(null);

    if (badId(id)) {
      setError("This item has no valid id. Refresh and try again.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/menu/${id}`, { method: "DELETE" });
      const data = await safeJson(res);

      if (!res.ok) {
        if (res.status === 401) router.replace("/admin/login");
        throw new Error((data as any)?.error || "Failed to delete item");
      }

      await refresh();
      if (editingId === id) resetForm();
    } catch (e: any) {
      setError(e?.message || "Delete failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-[var(--bg)] min-h-screen py-10 font-body overflow-x-hidden">
      <div className="px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="font-ticket text-xs uppercase tracking-widest text-paprika-dark mb-1">
              Admin
            </p>
            <h1 className="text-3xl font-display font-semibold text-[var(--ink)]">Menu</h1>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={refresh}
              className="h-10 px-4 rounded-full border border-[var(--line)] bg-paper font-medium hover:border-paprika hover:text-paprika transition-colors"
              type="button"
            >
              {loading ? "Loading…" : "Refresh"}
            </button>

            <button
              onClick={resetForm}
              className="h-10 px-4 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors"
              type="button"
            >
              New Item
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 bg-paprika/10 border border-paprika/30 rounded-lg p-4 text-sm text-paprika-dark">
            {error}
          </div>
        )}

        <div className="mt-8 grid lg:grid-cols-[0.95fr_1.05fr] gap-6 min-w-0">
          {/* Left list */}
          <div className="ticket-edge border border-[var(--line)] p-5 min-w-0">
            <div className="font-display font-semibold text-lg text-[var(--ink)]">Menu Items</div>

            {items.length === 0 ? (
              <div className="mt-4 text-sm text-[var(--color-muted)]">
                {loading ? "Loading items..." : "No items yet."}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {items.map((i) => (
                  <div
                    key={i.id}
                    className={[
                      "rounded-lg border p-4 min-w-0",
                      editingId === i.id ? "border-paprika bg-paprika/5" : "border-[var(--line)]",
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <div className="font-display font-semibold text-cocoa break-words">{i.title}</div>
                        <div className="mt-1 text-xs text-cocoa/50 uppercase font-ticket">
                          {categoryName(i.category)} • ₦{i.price.toLocaleString()}
                        </div>
                        <div className="mt-1 text-xs text-cocoa/50">
                          Options: <b>{i.options?.length ?? 0}</b>
                        </div>
                      </div>

                      <div className="flex gap-2 flex-wrap justify-end">
                        <button
                          onClick={() => startEdit(i)}
                          className="h-9 px-3 rounded-full border border-[var(--line)] bg-paper text-sm font-medium hover:border-paprika hover:text-paprika transition-colors"
                          type="button"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => router.push(`/admin/menu/${i.id}/options`)}
                          className="h-9 px-3 rounded-full border border-[var(--line)] bg-paper text-sm font-medium hover:border-paprika hover:text-paprika transition-colors"
                          type="button"
                        >
                          Add-ons
                        </button>

                        <button
                          onClick={() => removeItem(i.id)}
                          disabled={saving}
                          className="h-9 px-3 rounded-full bg-paprika text-paper text-sm font-medium hover:bg-paprika-dark transition-colors disabled:opacity-60"
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-sm text-cocoa/60">{i.description}</p>

                    {i.image && (
                      <div className="mt-2 flex items-center gap-3 min-w-0">
                        <img
                          src={i.image}
                          alt={i.title}
                          className="h-12 w-12 rounded-lg object-cover border border-[var(--line)] shrink-0"
                        />
                        <div className="text-xs text-cocoa/50 break-all min-w-0">
                          Image: <span className="font-medium">{i.image}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right form */}
          <div className="ticket-edge border border-[var(--line)] p-5">
            <div className="font-display font-semibold text-lg text-[var(--ink)]">{editing ? "Edit Item" : "Create Item"}</div>

            <div className="mt-4 grid gap-4">
              <Field label="Title">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[var(--line)] px-3 outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                  placeholder="e.g. Puff Puff"
                />
              </Field>

              <Field label="Description">
                <input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[var(--line)] px-3 outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                  placeholder="Short description..."
                />
              </Field>

              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Price (₦)">
                  <input
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    type="number"
                    min={0}
                    className="w-full h-11 rounded-xl border border-[var(--line)] px-3 outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                    placeholder="1500"
                  />
                </Field>

                <Field label="Category">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={categoriesLoading || categories.length === 0}
                    className="w-full h-11 rounded-xl border border-[var(--line)] px-3 outline-none focus:ring-2 focus:ring-[var(--color-accent)] bg-paper"
                  >
                    {categories.length === 0 && <option value="">No categories yet</option>}
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowAddCategory((v) => !v)}
                    className="mt-2 text-xs font-semibold text-paprika-dark hover:text-paprika underline underline-offset-4"
                  >
                    {showAddCategory ? "Cancel" : "+ Add new category"}
                  </button>

                  {showAddCategory && (
                    <div className="mt-2 flex gap-2">
                      <input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCategory();
                          }
                        }}
                        placeholder="e.g. Pastries"
                        className="flex-1 h-10 rounded-xl border border-[var(--line)] px-3 outline-none focus:ring-2 focus:ring-[var(--color-accent)] bg-paper text-sm"
                      />
                      <button
                        type="button"
                        onClick={addCategory}
                        disabled={addingCategory}
                        className="h-10 px-4 rounded-xl bg-cocoa text-paper text-sm font-medium hover:bg-paprika transition-colors disabled:opacity-60 shrink-0"
                      >
                        {addingCategory ? "Adding…" : "Add"}
                      </button>
                    </div>
                  )}
                </Field>
              </div>

              {categoriesError && (
                <div className="text-sm text-paprika-dark">{categoriesError}</div>
              )}

              {categories.length > 0 && (
                <details className="rounded-lg border border-[var(--line)] p-4">
                  <summary className="cursor-pointer font-display font-semibold text-[var(--ink)] text-sm">
                    Manage categories ({categories.length})
                  </summary>
                  <div className="mt-3 space-y-2">
                    {categories.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] px-3 py-2"
                      >
                        <span className="text-sm text-cocoa">{c.name}</span>
                        <button
                          type="button"
                          onClick={() => deleteCategory(c)}
                          disabled={deletingCategoryId === c.id}
                          className="text-xs font-medium text-paprika-dark hover:text-paprika disabled:opacity-60"
                        >
                          {deletingCategoryId === c.id ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-cocoa/50">
                    A category can only be deleted once no menu items are using it.
                  </p>
                </details>
              )}

              {/* ✅ NEW: Image uploader + preview + URL */}
              <div className="rounded-lg border border-[var(--line)] p-4">
                <div className="font-display font-semibold text-[var(--ink)]">Image (upload from gallery)</div>
                <div className="mt-1 text-sm text-[var(--color-muted)]">
                  Choose an image file and we’ll upload it to Supabase Storage and auto-fill the URL.
                </div>

                <div className="mt-3 flex flex-col gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={async (e) => {
                      const inputEl = e.currentTarget;
                      const file = inputEl.files?.[0];
                      if (!file) return;

                      try {
                        setError(null);
                        setUploading(true);
                        const url = await uploadMenuImage(file);
                        setImage(url);
                      } catch (err: any) {
                        setError(err?.message || "Upload failed");
                      } finally {
                        setUploading(false);
                        if (inputEl) inputEl.value = "";
                      }
                    }}
                  />

                  {uploading ? <div className="text-sm text-cocoa/50">Uploading…</div> : null}

                  {image ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={image}
                        alt="Preview"
                        className="h-20 w-20 rounded-xl object-cover border border-[var(--line)]"
                      />
                      <div className="w-full">
                        <div className="text-xs text-cocoa/50 mb-1">Image URL</div>
                        <input
                          value={image}
                          onChange={(e) => setImage(e.target.value)}
                          className="w-full h-11 rounded-xl border border-[var(--line)] px-3 outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                          placeholder="https://..."
                        />
                        <button
                          type="button"
                          onClick={() => setImage("")}
                          className="mt-2 h-9 px-3 rounded-full border border-[var(--line)] bg-paper text-sm font-semibold hover:bg-butter/40"
                        >
                          Remove image
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* ✅ OPTIONS BUILDER */}
              <div className="rounded-lg border border-[var(--line)] p-4">
                <div className="font-display font-semibold text-[var(--ink)]">Options (checkbox / radio)</div>
                <div className="mt-1 text-sm text-[var(--color-muted)]">
                  Add option groups like Flavor, Spice level, Extras…
                </div>

                {options.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {options.map((g, idx) => (
                      <div key={idx} className="rounded-xl border border-[var(--line)] p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--ink)]">{g.name}</div>
                            <div className="text-xs text-cocoa/50 uppercase mt-1">
                              {g.type} • {g.required ? "required" : "optional"}
                            </div>
                            <div className="text-sm text-cocoa/80 mt-2 break-words">
                              Choices: <b>{g.choices.map((c) => (c.price > 0 ? `${c.label} (+₦${c.price.toLocaleString()})` : c.label)).join(", ")}</b>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeGroup(idx)}
                            className="shrink-0 h-9 px-3 rounded-full border border-[var(--line)] bg-paper text-sm font-semibold hover:bg-butter/40"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="mt-3 grid sm:grid-cols-3 gap-3">
                          <select
                            value={g.type}
                            onChange={(e) => updateGroup(idx, { type: e.target.value as any })}
                            className="h-10 rounded-xl border border-[var(--line)] px-3 bg-paper"
                          >
                            <option value="single">single (radio)</option>
                            <option value="multi">multi (checkbox)</option>
                          </select>

                          <label className="h-10 rounded-xl border border-[var(--line)] px-3 flex items-center gap-2 bg-paper">
                            <input
                              type="checkbox"
                              checked={g.required}
                              onChange={(e) => updateGroup(idx, { required: e.target.checked })}
                            />
                            <span className="text-sm font-semibold">Required</span>
                          </label>

                          <input
                            className="h-10 rounded-xl border border-[var(--line)] px-3"
                            placeholder="Vanilla, Chocolate"
                            defaultValue={g.choices.map((c) => c.label).join(", ")}
                            onBlur={(e) => {
                              const newLabels = e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean);
                              // Preserve each choice's existing price if its label
                              // still matches — only brand-new labels get price 0.
                              // (Use the "Add-ons" page for setting prices per choice.)
                              const newChoices: Choice[] = newLabels.map((label) => {
                                const existing = g.choices.find((c) => c.label === label);
                                return { label, price: existing?.price ?? 0 };
                              });
                              updateGroup(idx, { choices: newChoices });
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 grid gap-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      value={ogName}
                      onChange={(e) => setOgName(e.target.value)}
                      className="h-11 rounded-xl border border-[var(--line)] px-3"
                      placeholder="Option group name (e.g. Flavor)"
                    />
                    <select
                      value={ogType}
                      onChange={(e) => setOgType(e.target.value as any)}
                      className="h-11 rounded-xl border border-[var(--line)] px-3 bg-paper"
                    >
                      <option value="single">single (radio)</option>
                      <option value="multi">multi (checkbox)</option>
                    </select>
                  </div>

                  <label className="rounded-xl border border-[var(--line)] px-3 py-3 flex items-center gap-2 bg-paper">
                    <input
                      type="checkbox"
                      checked={ogRequired}
                      onChange={(e) => setOgRequired(e.target.checked)}
                    />
                    <span className="text-sm font-semibold">Required</span>
                  </label>

                  <input
                    value={ogChoicesText}
                    onChange={(e) => setOgChoicesText(e.target.value)}
                    className="h-11 rounded-xl border border-[var(--line)] px-3"
                    placeholder="Choices (comma separated) e.g. Vanilla, Chocolate, Red Velvet"
                  />

                  <button
                    type="button"
                    onClick={addOptionGroup}
                    className="h-11 px-5 rounded-full border border-[var(--line)] bg-paper font-semibold hover:bg-butter/40"
                  >
                    Add option group
                  </button>
                </div>
              </div>

              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={save}
                  disabled={saving || uploading}
                  className="h-11 px-6 rounded-full bg-cocoa text-paper font-medium hover:bg-paprika transition-colors disabled:opacity-60"
                  type="button"
                >
                  {saving ? "Saving…" : editing ? "Update Item" : "Add Item"}
                </button>

                <button
                  onClick={resetForm}
                  className="h-11 px-6 rounded-full border border-[var(--line)] bg-paper font-medium hover:border-paprika hover:text-paprika transition-colors"
                  type="button"
                >
                  Clear
                </button>
              </div>

              <div className="text-xs text-cocoa/50">
                Make sure you have a Supabase Storage bucket named <b>menu_images</b> (Public).
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-sm font-semibold text-[var(--ink)] mb-2">{label}</div>
      {children}
    </label>
  );
}
