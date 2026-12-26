import {districts as areas} from "../state/districts.js";
// ==========================================
// LOCALSETU SHOPPING & RETAIL
// CATEGORY CONFIGURATION
// ==========================================

export const SHOPPING_CATEGORY = "Shopping & Retail";

export const SHOPPING_SLUG = "shopping";

export const SHOPPING_PATH = "/shopping";


// ==========================================
// RETAIL SUBCATEGORIES
// ==========================================

export const shoppingCategories = [
  {
    name: "Fashion & Clothing",
    slug: "fashion-clothing",
    icon: "shirt",
    symbol: "👕",
  },
  {
    name: "Mobile & Electronics",
    slug: "mobile-electronics",
    icon: "smartphone",
    symbol: "📱",
  },
  {
    name: "Jewellery & Accessories",
    slug: "jewellery-accessories",
    icon: "gem",
    symbol: "💎",
  },
  {
    name: "Grocery & Supermarkets",
    slug: "grocery-supermarkets",
    icon: "shopping-cart",
    symbol: "🛒",
  },
  {
    name: "Footwear",
    slug: "footwear",
    icon: "footprints",
    symbol: "👟",
  },
  {
    name: "Furniture & Home Decor",
    slug: "furniture-home-decor",
    icon: "armchair",
    symbol: "🛋️",
  },
  {
    name: "Beauty & Cosmetics",
    slug: "beauty-cosmetics",
    icon: "sparkles",
    symbol: "💄",
  },
  {
    name: "Books & Stationery",
    slug: "books-stationery",
    icon: "book-open",
    symbol: "📚",
  },
  {
    name: "Hardware & Electrical",
    slug: "hardware-electrical",
    icon: "wrench",
    symbol: "🔧",
  },
  {
    name: "Gifts & Toys",
    slug: "gifts-toys",
    icon: "gift",
    symbol: "🎁",
  },
  {
    name: "Automobile & Accessories",
    slug: "automobile-accessories",
    icon: "bike",
    symbol: "🏍️",
  },
  {
    name: "Other Retail Shops",
    slug: "other-retail-shops",
    icon: "store",
    symbol: "🏪",
  },
];


// ==========================================
// SUPPORTED DISTRICTS
// ==========================================

export const shoppingDistricts = [...areas];


// ==========================================
// CATEGORY HELPERS
// ==========================================

export function getShoppingCategory(slug) {
  return (
    shoppingCategories.find(
      (category) => category.slug === slug
    ) || null
  );
}


export function isShoppingCategory(slug) {
  return getShoppingCategory(slug) !== null;
}


export function getShoppingCategoryName(slug) {
  return (
    getShoppingCategory(slug)?.name ||
    "Unknown Category"
  );
}


export default shoppingCategories;