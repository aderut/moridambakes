import MenuClient from "./MenuClient";
import { getMenuData } from "@/app/lib/menuData";

// Menu is read on the server and refreshed every 30 seconds, so it shows
// immediately instead of waiting for a second request after the page opens.
export const revalidate = 30;

export default async function MenuPage() {
  const { items, categories } = await getMenuData();
  return <MenuClient initialItems={items} initialCategories={categories} />;
}
