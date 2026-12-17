// Dummy catalogue for design work only. Replace with API data later.
import type { Category } from "./site";

export type CategorySlug = Category["slug"];

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  price: number; // INR
  originalPrice?: number;
  description: string;
  features: string[];
  images: string[]; // empty for now -> ImagePlaceholder
  rating: number;
  reviewCount: number;
  inStock: boolean;
};

const base = {
  images: [] as string[],
  inStock: true,
};

export const products: Product[] = [
  { ...base, id: "1", slug: "royal-wedding-talwar", name: "Royal Wedding Talwar", category: "wedding-swords", price: 12500, originalPrice: 15000,
    description: "A ceremonial talwar with a polished curved blade and a decorated hilt, made for the wedding procession.",
    features: ["Polished steel blade", "Decorated brass hilt", "Velvet-lined scabbard"], rating: 4.8, reviewCount: 42 },
  { ...base, id: "2", slug: "groom-ceremonial-sword", name: "Groom Ceremonial Sword", category: "wedding-swords", price: 8900,
    description: "Lightweight and balanced, this sword is built to be carried comfortably through long ceremonies.",
    features: ["Lightweight build", "Engraved blade", "Gift box included"], rating: 4.6, reviewCount: 27 },
  { ...base, id: "3", slug: "heritage-kirpan-sword", name: "Heritage Kirpan Sword", category: "wedding-swords", price: 10200, originalPrice: 11800,
    description: "A traditional design with clean lines and a hand-finished edge.",
    features: ["Hand-finished edge", "Wooden grip", "Cloth sheath"], rating: 4.7, reviewCount: 19 },
  { ...base, id: "4", slug: "forged-battle-talwar", name: "Forged Battle Talwar", category: "special-swords", price: 18500,
    description: "A full-size talwar forged in the classic style, with a strong spine and a fine taper.",
    features: ["Hand-forged carbon steel", "Full tang", "Leather-wrapped grip"], rating: 4.9, reviewCount: 61 },
  { ...base, id: "5", slug: "engraved-dhal-and-sword-set", name: "Engraved Dhal & Sword Set", category: "special-swords", price: 24000, originalPrice: 27500,
    description: "A matching shield and blade set with fine hand engraving, made for display or ceremony.",
    features: ["Matching shield and sword", "Hand engraving", "Wooden display stand"], rating: 4.8, reviewCount: 33 },
  { ...base, id: "6", slug: "silver-hilt-talwar", name: "Silver-Hilt Talwar", category: "special-swords", price: 21000,
    description: "A statement piece with a silver-toned hilt and a mirror-polished blade.",
    features: ["Mirror polish", "Silver-toned hilt", "Presentation case"], rating: 4.5, reviewCount: 14 },
  { ...base, id: "7", slug: "classic-katana", name: "Classic Katana", category: "japanese-swords", price: 16500,
    description: "A katana-style blade with a wrapped handle and a traditional guard.",
    features: ["Folded carbon steel", "Wrapped handle", "Wooden saya"], rating: 4.7, reviewCount: 52 },
  { ...base, id: "8", slug: "wakizashi-short-blade", name: "Wakizashi Short Blade", category: "japanese-swords", price: 11800,
    description: "A shorter companion blade, quick in the hand and neat on a display rack.",
    features: ["Compact length", "Hand-sharpened edge", "Black lacquer sheath"], rating: 4.6, reviewCount: 22 },
  { ...base, id: "9", slug: "steel-kirpan-small", name: "Steel Kirpan (Small)", category: "kirpans-kataars", price: 1800,
    description: "A small, simple kirpan in solid steel, made for everyday carry as a symbol.",
    features: ["Solid steel", "Cloth gatra strap", "Pocket-safe sheath"], rating: 4.9, reviewCount: 120 },
  { ...base, id: "10", slug: "punch-dagger-kataar", name: "Punch Dagger Kataar", category: "kirpans-kataars", price: 3200, originalPrice: 3800,
    description: "A traditional push dagger with a solid H-grip and a triangular blade.",
    features: ["H-grip handle", "Triangular blade", "Leather cover"], rating: 4.4, reviewCount: 18 },
  { ...base, id: "11", slug: "crossed-swords-wall-set", name: "Crossed Swords Wall Set", category: "wall-hanging", price: 9800,
    description: "Two display swords on a wooden plaque, ready to hang in a hall or study.",
    features: ["Two blades", "Polished wood plaque", "Wall mounts included"], rating: 4.7, reviewCount: 37 },
  { ...base, id: "12", slug: "decorative-talwar-plaque", name: "Decorative Talwar Plaque", category: "wall-hanging", price: 7400,
    description: "A single talwar on a carved plaque, a quiet piece of heritage for your wall.",
    features: ["Carved wood plaque", "Display-grade blade", "Ready to hang"], rating: 4.5, reviewCount: 25 },
];

export const getAllProducts = (): Product[] => products;

export const getProductBySlug = (slug: string): Product | undefined =>
  products.find((p) => p.slug === slug);

export const getProductsByCategory = (category: CategorySlug): Product[] =>
  products.filter((p) => p.category === category);

// Bestsellers: the 4 most-reviewed products.
export const getBestsellers = (): Product[] =>
  [...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 4);
