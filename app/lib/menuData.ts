import { supabaseAdmin } from "@/app/lib/supabaseAdmin";

export type MenuRow = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  image: string | null;
};

export type CategoryRow = { id: string; name: string; slug: string; sort_order: number };

// Read on the server so the menu is already inside the page when it
// arrives — nothing has to be fetched afterwards. Never throws: if the
// database can't be reached the page just renders with an empty list.
export async function getMenuData(): Promise<{ items: MenuRow[]; categories: CategoryRow[] }> {
  try {
    const [menu, cats] = await Promise.all([
      supabaseAdmin
        .from("menu_items")
        .select("id,title,description,price,category,image")
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("categories")
        .select("id,name,slug,sort_order")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ]);
    return {
      items: (menu.data ?? []) as MenuRow[],
      categories: (cats.data ?? []) as CategoryRow[],
    };
  } catch {
    return { items: [], categories: [] };
  }
}
