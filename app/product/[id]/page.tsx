import ProductClient from "./ProductClient";
import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

// Refreshed every 30 seconds, so the product photo comes with the page
export const revalidate = 30;

export default async function ProductPage({
                                            params,
                                          }: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const p = typeof (params as any)?.then === "function" ? await (params as any) : params;
  const id = p?.id || "";

  let product: any = null;
  let categories: any[] = [];
  try {
    if (id && id !== "undefined" && id !== "null") {
      const [prod, cats] = await Promise.all([
        supabaseAdmin
          .from("menu_items")
          .select("id,title,description,price,category,image,options")
          .eq("id", id)
          .maybeSingle(),
        supabaseAdmin
          .from("categories")
          .select("id,name,slug,sort_order")
          .order("sort_order", { ascending: true }),
      ]);
      product = prod.data ?? null;
      categories = cats.data ?? [];
    }
  } catch {
    // fall back to the client-side fetch inside ProductClient
  }

  return <ProductClient id={id} initialProduct={product} initialCategories={categories} />;
}
