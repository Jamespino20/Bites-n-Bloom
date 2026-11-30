// Real Sibol menu, prices in centavos. Seeded into Postgres; also the
// source of truth the defense prototypes already demo.

export type SeedAddon = { name: string; price: number };
export type SeedVariant = { name: string; priceAdjustment: number };
export type SeedProduct = {
  name: string;
  details?: string;
  basePrice: number;
  variants?: SeedVariant[];
  isSpecial?: boolean;
};
export type SeedCategory = { name: string; products: SeedProduct[] };

export const ADDONS: SeedAddon[] = [
  { name: "Espresso Shot", price: 4000 },
  { name: "Sub Oat", price: 5000 },
  { name: "Cream on Top", price: 4500 },
  { name: "Coffee Jelly", price: 2000 },
  { name: "Florist Arrangement", price: 8000 },
  { name: "Premium Wrapping", price: 5000 },
  { name: "Greeting Card", price: 3000 },
];

export const MENU: SeedCategory[] = [
  {
    name: "Premium Coffee",
    products: [
      { name: "Americano", basePrice: 8900, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Cafe Latte", basePrice: 10000, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Spanish Latte", basePrice: 11000, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Salted Caramel Latte", basePrice: 12000, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Cafe Mocha", basePrice: 12500, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Roasted Almond Latte", basePrice: 13500, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Seasalt Cream Latte", basePrice: 13000, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Caramel Macchiato", basePrice: 14500, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "French Vanilla", basePrice: 13500, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Caramel Latte", basePrice: 13500, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "White Mocha", basePrice: 13500, variants: [{ name: "Hot", priceAdjustment: 0 }, { name: "Iced", priceAdjustment: 1000 }] },
      { name: "Mont Blanc (Signature)", basePrice: 13000, isSpecial: true },
    ],
  },
  {
    name: "Matcha Series",
    products: [
      { name: "Matcha Latte", basePrice: 12000 },
      { name: "Seasalt Matcha", basePrice: 14000 },
      { name: "Biscoff Matcha", basePrice: 15500, isSpecial: true },
      { name: "Strawberry Matcha", basePrice: 13000 },
      { name: "Ube Matcha", basePrice: 14000 },
    ],
  },
  {
    name: "Milk Based",
    products: [
      { name: "Pinkberry", basePrice: 10500, variants: [{ name: "16oz", priceAdjustment: 0 }, { name: "22oz", priceAdjustment: 2000 }] },
      { name: "Blueberry Milk", basePrice: 10500, variants: [{ name: "16oz", priceAdjustment: 0 }, { name: "22oz", priceAdjustment: 2000 }] },
      { name: "Nutella Oreo Milk", basePrice: 14000, variants: [{ name: "16oz", priceAdjustment: 0 }, { name: "22oz", priceAdjustment: 2000 }] },
      { name: "Biscoff Latte", basePrice: 15500, variants: [{ name: "16oz", priceAdjustment: 0 }, { name: "22oz", priceAdjustment: 1000 }] },
      { name: "Ube Latte", basePrice: 14000, variants: [{ name: "16oz", priceAdjustment: 0 }, { name: "22oz", priceAdjustment: 2000 }] },
    ],
  },
  {
    name: "Refreshment",
    products: [
      { name: "Blueberry Soda", basePrice: 11000 },
      { name: "Lychee Soda", basePrice: 11000 },
      { name: "Sweet Grapes Soda", basePrice: 11000 },
      { name: "Red Iced Tea", basePrice: 9000 },
      { name: "Butterfly Pea Tea", basePrice: 11500 },
      { name: "Pink Lemonade", basePrice: 9500 },
      { name: "Blue Lemonade", basePrice: 9900 },
    ],
  },
  {
    name: "Birthday Drinks",
    products: [
      { name: "Matcha Birthday Drink", basePrice: 15000, isSpecial: true },
      { name: "Ube Birthday Drink", basePrice: 14000, isSpecial: true },
    ],
  },
  {
    name: "Snacks",
    products: [
      { name: "Combo 1 Chicken Poppers + Fries", basePrice: 11500 },
      { name: "Combo 2 Nuggets + Fries", basePrice: 12000 },
      { name: "Combo 3 Hungarian + Fries", basePrice: 13000 },
      { name: "Flavored Fries", basePrice: 5000 },
      { name: "Cheesy Bacon Fries", basePrice: 12000 },
      { name: "Pepper Con Carne Nachos", basePrice: 14900 },
      { name: "Cheesy Chicken Nachos", basePrice: 14900 },
      { name: "Hungarian Sandwich + Fries", basePrice: 12000 },
      { name: "Calamares w/ Dip", basePrice: 12000 },
      { name: "Big Siomai (4pcs)", basePrice: 6000 },
    ],
  },
  {
    name: "Pasta",
    products: [
      { name: "Creamy Hungarian Carbonara", basePrice: 16900, isSpecial: true },
      { name: "Cafe Spaghetti", basePrice: 14900 },
    ],
  },
  {
    name: "Desserts",
    products: [
      { name: "Banana Muffin", basePrice: 6000 },
      { name: "Choco Muffin", basePrice: 7000 },
      { name: "Red Velvet Cookie", basePrice: 8000 },
      { name: "Chocolate Chip Cookie", basePrice: 5500 },
      { name: "S'mores Cookie", basePrice: 6000 },
      { name: "Biscoff Cookie", basePrice: 6000 },
    ],
  },
  {
    name: "Chicken Wings",
    products: [
      { name: "Buffalo Wings + Fries", basePrice: 14900 },
      { name: "Cheesy Wings + Fries", basePrice: 14900 },
      { name: "Honeysoy + Fries", basePrice: 14900 },
      { name: "Garlic Parmesan + Fries", basePrice: 15900 },
      { name: "Wings + Garlic Rice", basePrice: 13500 },
    ],
  },
  {
    name: "Rice Meals",
    products: [
      { name: "Beef Tapa", basePrice: 15900 },
      { name: "Honey Pork Spicy", basePrice: 14500 },
      { name: "Lechon Sisig", basePrice: 15500 },
      { name: "Crispy Chicken Sisig", basePrice: 14000 },
      { name: "Chicken Pastil", basePrice: 12500 },
      { name: "Hungarian Sausage", basePrice: 12000 },
      { name: "Chicken Katsu", basePrice: 13000 },
      { name: "Breaded Porkchop", basePrice: 15000 },
      { name: "Grilled Chicken", basePrice: 14500 },
      { name: "Beef Shawarma Rice", basePrice: 16500 },
      { name: "Siomai Rice", basePrice: 9900 },
      { name: "Shanghai Rice", basePrice: 9900 },
    ],
  },
  {
    name: "Bouquets & Flowers",
    products: [
      { name: "Mini Posy", details: "A little hello in season blooms", basePrice: 18000 },
      {
        name: "Classic Hand Bouquet",
        details: "Season blooms, hand-tied by our florist",
        basePrice: 35000,
        variants: [{ name: "Petite", priceAdjustment: 0 }, { name: "Grande", priceAdjustment: 15000 }],
      },
      {
        name: "Signature Garden Bouquet",
        details: "Our showpiece arrangement, florist's choice",
        basePrice: 55000,
        variants: [{ name: "Petite", priceAdjustment: 0 }, { name: "Grande", priceAdjustment: 20000 }],
        isSpecial: true,
      },
      { name: "Premium Rose Dozen", details: "Twelve fresh roses, boxed", basePrice: 85000 },
      { name: "Dried Flower Jar", details: "Lasts for months, no watering", basePrice: 25000 },
      { name: "Boutonniere", details: "For entourage & events", basePrice: 12000 },
    ],
  },
];
