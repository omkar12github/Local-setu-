import { useRef } from "react";
import "../../styles/premiumShoppingCategories.css";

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


const categoryColors = {
  "fashion-clothing": ["#fff0f5", "#ad356c"],
  "mobile-electronics": ["#eaf3ff", "#245db0"],
  "jewellery-accessories": ["#fff5db", "#966510"],
  "grocery-supermarkets": ["#e6f8e9", "#1d7842"],
  footwear: ["#fff0df", "#b45419"],
  "furniture-home-decor": ["#efe9ff", "#6948a2"],
  "beauty-cosmetics": ["#ffeaf4", "#ad3877"],
  "books-stationery": ["#e5f7f8", "#146b73"],
  "hardware-electrical": ["#edf0f6", "#475a76"],
  "gifts-toys": ["#ffebeb", "#b23939"],
  "automobile-accessories": ["#e7edff", "#3456a9"],
  "other-retail-shops": ["#e7f7ee", "#176744"]
};

export default function ShoppingCategories({
  categories = [],
  selected = "",
  onSelect,
}) {
  const trackRef = useRef(null);

  const selectedCategory = categories.find(
    item => item.slug === selected
  );

  function move(direction) {
    const track = trackRef.current;

    if (!track) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    track.scrollBy({
      left: direction * Math.max(160, track.clientWidth * 0.75),
      behavior: reducedMotion ? "auto" : "smooth"
    });
  }

  function selectCategory(slug, event) {
    onSelect(selected === slug ? "" : slug);

    const track = trackRef.current;

    if (
      track &&
      track.scrollWidth > track.clientWidth
    ) {
      const card = event.currentTarget;

      const target =
        track.scrollLeft +
        card.getBoundingClientRect().left -
        track.getBoundingClientRect().left -
        (track.clientWidth - card.offsetWidth) / 2;

      track.scrollTo({
        left: target,
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth"
      });
    }
  }

  return (
    <div className="ls-retail-categories">

      <div className="ls-retail-toolbar">

        <div className="ls-retail-selection">

          <button
            type="button"
            className="ls-retail-all"
            aria-pressed={!selected}
            onClick={() => onSelect("")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="2"/>
              <rect x="14" y="3" width="7" height="7" rx="2"/>
              <rect x="3" y="14" width="7" height="7" rx="2"/>
              <rect x="14" y="14" width="7" height="7" rx="2"/>
            </svg>

            All Categories
          </button>

          <span
            className="ls-retail-selection-text"
            aria-live="polite"
          >
            {selectedCategory
              ? selectedCategory.name
              : `${categories.length} categories available`}
          </span>

        </div>

        <div className="ls-retail-navigation">

          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous categories"
          >
            &#8249;
          </button>

          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next categories"
          >
            &#8250;
          </button>

        </div>

      </div>

      <div
        className="ls-retail-grid"
        ref={trackRef}
        role="group"
        aria-label="Shopping categories"
      >

        {categories.map(category => {

          const active = selected === category.slug;

          const colors = categoryColors[category.slug] ||
            ["#e9f6ef", "#086044"];

          return (
            <button
              type="button"
              key={category.id || category.slug}
              aria-pressed={active}
              className={
                "ls-retail-card" +
                (active ? " ls-retail-active" : "")
              }
              style={{
                "--retail-bg": colors[0],
                "--retail-accent": colors[1]
              }}
              onClick={event =>
                selectCategory(category.slug, event)
              }
            >

              {active && (
                <span
                  className="ls-retail-check"
                  aria-hidden="true"
                >
                  &#10003;
                </span>
              )}

              <span className="ls-retail-art" aria-hidden="true">

                <span className="ls-retail-orbit" />

                <span className="ls-retail-icon">
                  {categoryIcons[category.slug] ||
                    String.fromCodePoint(0x1F3EA)}
                </span>

              </span>

              <strong>
                {category.name}
              </strong>

              <span className="ls-retail-action">
                {active ? "Selected" : "Explore"}

                <span aria-hidden="true">
                  {active ? "\u2713" : "\u2192"}
                </span>

              </span>

            </button>
          );
        })}

      </div>

    </div>
  );
}
