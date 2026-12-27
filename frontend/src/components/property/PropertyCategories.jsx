import React, {
  useMemo,
  useState,
} from "react";

import "../../styles/property/propertyCategories.css";


const CATEGORY_CONFIG = {

  "single-room": {
    icon: "🚪",
    group: "residential",
    description: "Independent rental rooms",
  },

  "independent-house": {
    icon: "🏠",
    group: "residential",
    description: "Private family homes",
  },

  "apartment-flat": {
    icon: "🏢",
    group: "residential",
    description: "Modern apartments",
  },

  "pg-accommodation": {
    icon: "🛏️",
    group: "residential",
    description: "Paying guest accommodation",
  },

  "boys-hostel": {
    icon: "🏬",
    group: "residential",
    description: "Student accommodation",
  },

  "girls-hostel": {
    icon: "🏘️",
    group: "residential",
    description: "Student accommodation",
  },

  "villa": {
    icon: "🏡",
    group: "residential",
    description: "Spacious private villas",
  },

  "shop-showroom": {
    icon: "🏪",
    group: "commercial",
    description: "Retail business spaces",
  },

  "office-space": {
    icon: "💼",
    group: "commercial",
    description: "Professional workspaces",
  },

  "commercial-building": {
    icon: "🏙️",
    group: "commercial",
    description: "Commercial buildings",
  },

  "warehouse-godown": {
    icon: "🏭",
    group: "commercial",
    description: "Storage and logistics",
  },

  "residential-plot": {
    icon: "🌳",
    group: "land",
    description: "Build your dream home",
  },

  "agricultural-land": {
    icon: "🌾",
    group: "land",
    description: "Farming and agriculture",
  },

  "industrial-land": {
    icon: "⚙️",
    group: "land",
    description: "Industrial development",
  },

  "farmhouse": {
    icon: "🌿",
    group: "residential",
    description: "Homes surrounded by nature",
  },

  "other-property": {
    icon: "📍",
    group: "other",
    description: "Explore more opportunities",
  },
};


const GROUPS = [
  { id: "all", label: "All Properties" },
  { id: "residential", label: "Residential" },
  { id: "commercial", label: "Commercial" },
  { id: "land", label: "Land & Plots" },
  { id: "other", label: "Others" },
];


export default function PropertyCategories({
  categories = [],
  statistics,
  selectedCategory,
  onSelect,
  loading,
  error,
  onRetry,
}) {

  const [group, setGroup] = useState("all");

  const [search, setSearch] = useState("");

  const [expanded, setExpanded] = useState(false);


  const counts = useMemo(() => {

    const result = {};

    for (const item of statistics?.categories || []) {
      result[item.category__slug] = Number(item.total) || 0;
    }

    return result;

  }, [statistics]);


  const filtered = useMemo(() => {

    const keyword = search.trim().toLowerCase();

    return categories.filter(item => {

      const config = CATEGORY_CONFIG[item.slug];

      const currentGroup =
        config?.group || "other";

      const groupMatches =
        group === "all" || group === currentGroup;

      const text = [
        item.name,
        item.slug,
        item.description,
        config?.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return groupMatches && text.includes(keyword);

    });

  }, [categories, group, search]);


  const visibleCategories =
    expanded || search.trim()
      ? filtered
      : filtered.slice(0, 8);


  function changeGroup(value) {
    setGroup(value);
    setExpanded(false);
  }


  function resetCategories() {
    setSearch("");
    setGroup("all");
    setExpanded(false);
  }


  return (
    <section className="ls-property-container ls-pcat-section">

      <div className="ls-pcat-heading">

        <div>

          <span className="ls-prop-kicker">
            PROPERTY DIRECTORY
          </span>

          <h2>Explore Property Categories</h2>

          <p>
            Discover residential spaces, commercial
            properties and land across Jharkhand.
          </p>

        </div>

        <div className="ls-pcat-search">

          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M16 16l5 5" />
          </svg>

          <input
            type="search"
            value={search}
            maxLength={80}
            aria-label="Search property categories"
            placeholder="Search categories..."
            onChange={event =>
              setSearch(event.target.value)
            }
          />

        </div>

      </div>


      <div
        className="ls-pcat-tabs"
        role="group"
        aria-label="Property category groups"
      >

        {GROUPS.map(item => (

          <button
            key={item.id}
            type="button"
            aria-pressed={group === item.id}
            className={group === item.id ? "active" : ""}
            onClick={() => changeGroup(item.id)}
          >
            {item.label}
          </button>

        ))}

      </div>


      {loading ? (

        <div
          className="ls-pcat-grid"
          role="status"
          aria-label="Loading property categories"
        >

          {Array.from({ length: 8 }, (_, index) => (
            <div
              className="ls-pcat-skeleton"
              key={index}
            />
          ))}

        </div>

      ) : error ? (

        <div className="ls-prop-empty" role="alert">

          <h3>Unable to load categories</h3>

          <button
            type="button"
            className="ls-prop-outline"
            onClick={onRetry}
          >
            Try Again
          </button>

        </div>

      ) : filtered.length === 0 ? (

        <div className="ls-prop-empty">

          <h3>No matching categories</h3>

          <p>Try another category or keyword.</p>

          <button
            type="button"
            className="ls-prop-outline"
            onClick={resetCategories}
          >
            Reset Categories
          </button>

        </div>

      ) : (

        <>

          <div className="ls-pcat-grid">

            {visibleCategories.map(item => {

              const config =
                CATEGORY_CONFIG[item.slug] || {};

              const selected =
                selectedCategory === item.slug;

              const count =
                statistics?.categories
                  ? counts[item.slug] || 0
                  : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={
                    selected
                      ? "ls-pcat-card selected"
                      : "ls-pcat-card"
                  }
                  aria-pressed={selected}
                  onClick={() => onSelect(item.slug)}
                >

                  <div className="ls-pcat-top">

                    <span
                      className="ls-pcat-icon"
                      aria-hidden="true"
                    >
                      {config.icon || "🏠"}
                    </span>

                    <span
                      className="ls-pcat-arrow"
                      aria-hidden="true"
                    >
                      ↗
                    </span>

                  </div>

                  <h3>{item.name}</h3>

                  <p>
                    {config.description ||
                      item.description ||
                      "Explore available properties"}
                  </p>

                  <div className="ls-pcat-footer">

                    <span>
                      {count === null
                        ? "Explore listings"
                        : `${count} ${
                            count === 1
                              ? "Property"
                              : "Properties"
                          }`}
                    </span>

                    {selected && (
                      <strong>✓ Selected</strong>
                    )}

                  </div>

                </button>
              );
            })}

          </div>

          <p className="ls-pcat-count-note">
            Property counts include all published
            listings across Jharkhand.
          </p>

          {filtered.length > 8 && !search.trim() && (

            <div className="ls-pcat-expand">

              <button
                type="button"
                aria-expanded={expanded}
                onClick={() =>
                  setExpanded(previous => !previous)
                }
              >
                {expanded
                  ? "Show Fewer Categories ↑"
                  : `View All ${filtered.length} Categories ↓`}
              </button>

            </div>
          )}

        </>

      )}

    </section>
  );
}