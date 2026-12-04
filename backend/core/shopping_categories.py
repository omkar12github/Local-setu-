# ==========================================
# LOCALSETU SHOPPING & RETAIL
# CATEGORY CONFIGURATION
# ==========================================

SHOPPING_CATEGORY = "Shopping & Retail"

SHOPPING_CATEGORY_SLUG = "shopping"


# ==========================================
# RETAIL SUBCATEGORIES
# ==========================================

SHOP_CATEGORIES = [
    {
        "name": "Fashion & Clothing",
        "slug": "fashion-clothing",
        "icon": "shirt",
        "description": (
            "Dress shops, saree shops, boutiques, "
            "garment stores and clothing showrooms."
        ),
        "sort_order": 1,
    },
    {
        "name": "Mobile & Electronics",
        "slug": "mobile-electronics",
        "icon": "smartphone",
        "description": (
            "Mobile phones, accessories, computers, "
            "televisions and electronic appliances."
        ),
        "sort_order": 2,
    },
    {
        "name": "Jewellery & Accessories",
        "slug": "jewellery-accessories",
        "icon": "gem",
        "description": (
            "Jewellery shops, watches, fashion "
            "accessories and ornaments."
        ),
        "sort_order": 3,
    },
    {
        "name": "Grocery & Supermarkets",
        "slug": "grocery-supermarkets",
        "icon": "shopping-cart",
        "description": (
            "Kirana stores, general stores, "
            "supermarkets and daily essentials."
        ),
        "sort_order": 4,
    },
    {
        "name": "Footwear",
        "slug": "footwear",
        "icon": "footprints",
        "description": (
            "Shoes, sandals, slippers "
            "and footwear showrooms."
        ),
        "sort_order": 5,
    },
    {
        "name": "Furniture & Home Decor",
        "slug": "furniture-home-decor",
        "icon": "armchair",
        "description": (
            "Furniture, home furnishings "
            "and decorative products."
        ),
        "sort_order": 6,
    },
    {
        "name": "Beauty & Cosmetics",
        "slug": "beauty-cosmetics",
        "icon": "sparkles",
        "description": (
            "Cosmetic shops, skincare products "
            "and personal care products."
        ),
        "sort_order": 7,
    },
    {
        "name": "Books & Stationery",
        "slug": "books-stationery",
        "icon": "book-open",
        "description": (
            "Bookshops, stationery stores "
            "and educational supplies."
        ),
        "sort_order": 8,
    },
    {
        "name": "Hardware & Electrical",
        "slug": "hardware-electrical",
        "icon": "wrench",
        "description": (
            "Hardware stores, electrical supplies, "
            "construction materials and sanitaryware."
        ),
        "sort_order": 9,
    },
    {
        "name": "Gifts & Toys",
        "slug": "gifts-toys",
        "icon": "gift",
        "description": (
            "Gift shops, toys, games "
            "and decorative gift items."
        ),
        "sort_order": 10,
    },
    {
        "name": "Automobile & Accessories",
        "slug": "automobile-accessories",
        "icon": "bike",
        "description": (
            "Vehicle showrooms, spare parts "
            "and automobile accessories."
        ),
        "sort_order": 11,
    },
    {
        "name": "Other Retail Shops",
        "slug": "other-retail-shops",
        "icon": "store",
        "description": (
            "Other local retail shops "
            "and specialty stores."
        ),
        "sort_order": 12,
    },
]


# ==========================================
# CATEGORY LOOKUP
# ==========================================

SHOP_CATEGORY_MAP = {
    category["slug"]: category
    for category in SHOP_CATEGORIES
}


def get_shop_category(slug):
    return SHOP_CATEGORY_MAP.get(slug)


def is_valid_shop_category(slug):
    return slug in SHOP_CATEGORY_MAP