export type MenuCategory = "cakes" | "smallchops" | "all";

export type MenuItem = {
    id: string;              // ✅ MUST be required
    title: string;
    description: string;
    price: number;
    category: "cakes" | "smallchops";
    image?: string;
};
