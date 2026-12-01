// Product photography map. Files live in sibol/public/menu/ — real brand
// shots are used where they exist; generated category art fills the rest.
// Anything missing degrades to the clean text rows (never broken images).

export const PRODUCT_IMAGES: Record<string, string> = {
  "Biscoff Latte": "/menu/biscoff-latte.png",
  "Beef Shawarma Rice": "/menu/beef-shawarma-rice.png",
  "Cafe Spaghetti": "/menu/cafe-spaghetti.png",
  "Creamy Hungarian Carbonara": "/menu/creamy-mushroom-carbonara.png",
  "Grilled Chicken": "/menu/grilled-chicken.png",
  "Siomai Rice": "/menu/siomai-rice.png",
  // Saved by the cafe team (drop the file, it appears — no code change):
  "Matcha Latte": "/menu/matcha-latte.jpg",
};

export const CATEGORY_META: Record<
  string,
  { tagline?: string; photo?: string; footnote?: string }
> = {
  "Premium Coffee": {
    tagline: "Crafted with premium beans, brewed fresh in every cup.",
    photo: "/menu/espresso-based.png",
  },
  "Matcha Series": {
    tagline: "Where premium matcha meets creamy perfection.",
    photo: "/menu/matcha-latte.jpg",
  },
  "Milk Based": {
    tagline: "Creamy classics · crafted to comfort",
    photo: "/menu/cat-milk.webp",
  },
  Refreshment: {
    tagline: "Sodas, lemonades, & teas",
    photo: "/menu/refreshment-series.png",
  },
  "Birthday Drinks": {
    tagline: "Sip · celebrate · repeat",
    photo: "/menu/ube-matcha-series.png",
  },
  Snacks: {
    tagline: "Perfect bites, everytime",
    photo: "/menu/cat-snacks.webp",
  },
  Pasta: { photo: "/menu/cat-pasta.webp" },
  Desserts: {
    footnote:
      "Our dessert selection changes daily based on what's freshly prepared and available in our display.",
    photo: "/menu/gallery/pastries.jpg",
  },
  "Chicken Wings": { photo: "/menu/cat-wings.webp" },
  "Rice Meals": { photo: "/menu/gallery/rice-meals.jpg" },
  "Bouquets & Flowers": {
    tagline: "Fresh and dried arrangements",
    photo: "/menu/bouquet.jpg",
  },
};

export const GALLERY: { src: string; alt: string }[] = [
  { src: "/menu/gallery/rice-meals.jpg", alt: "Cheesy wings with fries, honeysoy wings, and chicken katsu rice meals" },
  { src: "/menu/gallery/refreshment-series.jpg", alt: "Blue lemonade, pink lemonade, and red iced tea" },
  { src: "/menu/gallery/new-menu.jpg", alt: "Beef shawarma rice and siomai rice" },
  { src: "/menu/gallery/pastries.jpg", alt: "Fresh muffins, loaves, and cookies" },
  { src: "/menu/matcha-latte.jpg", alt: "Iced matcha lattes in Sibol cups" },
  { src: "/menu/biscoff-latte.jpg", alt: "Biscoff latte topped with cookie crumbs" },
];

export function productImage(name: string): string | undefined {
  return PRODUCT_IMAGES[name];
}
