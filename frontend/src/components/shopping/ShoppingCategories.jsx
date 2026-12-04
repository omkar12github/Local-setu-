const categoryIcons = {
  "fashion-clothing": "👕",
  "mobile-electronics": "📱",
  "jewellery-accessories": "💎",
  "grocery-supermarkets": "🛒",
  footwear: "👟",
  "furniture-home-decor": "🛋️",
  "beauty-cosmetics": "✨",
  "books-stationery": "📚",
  "hardware-electrical": "🔧",
  "gifts-toys": "🎁",
  "automobile-accessories": "🚗",
  "other-retail-shops": "🏪",
};

export default function ShoppingCategories({
  categories = [],
  selected = "",
  onSelect,
}) {
  return (
    <div className="ls-shop-category-grid">
      {categories.map((category) => (
        <button
          type="button"
          key={category.id}
          aria-pressed={selected === category.slug}
          className={`ls-shop-category-card ${
            selected === category.slug ? "is-selected" : ""
          }`}
          onClick={() =>
            onSelect(
              selected === category.slug
                ? ""
                : category.slug
            )
          }
        >
          <span
            className="ls-shop-category-icon"
            aria-hidden="true"
          >
            {categoryIcons[category.slug] || "🏪"}
          </span>

          <strong>{category.name}</strong>

          <span className="ls-shop-category-action">
            Explore category →
          </span>
        </button>
      ))}
    </div>
  );
}