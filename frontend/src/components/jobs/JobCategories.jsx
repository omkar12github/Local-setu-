const categoryIcons = {
  "it-computer": "💻",
  "teaching-education": "🎓",
  "office-administration": "💼",
  "sales-marketing": "📊",
  "retail-store": "🏪",
  "accounts-finance": "🧮",
  healthcare: "🏥",
  "delivery-logistics": "📦",
  "hospitality-restaurants": "🍽️",
  "technical-maintenance": "⚙️",
  "customer-support": "🎧",
  agriculture: "🌱",
  manufacturing: "🏭",
  "internships-apprenticeships": "📚",
  "other-jobs": "🗂️",
};


export default function JobCategories({
  categories = [],
  statistics = [],
  selectedCategory = "",
  onSelect,
  loading = false,
}) {

  const counts = new Map(
    statistics.map((category) => [
      category.slug,
      category.count,
    ])
  );


  if (loading) {
    return (
      <div className="ls-job-category-grid">
        {Array.from({ length: 15 }, (_, index) => (
          <div
            key={index}
            className="ls-job-category-skeleton ls-job-skeleton"
          />
        ))}
      </div>
    );
  }


  if (!categories.length) {
    return (
      <div className="ls-job-empty">
        <h3>No categories available</h3>

        <p>
          Job categories will appear here when available.
        </p>
      </div>
    );
  }


  return (
    <div className="ls-job-category-grid">

      {categories.map((category) => {

        const count = counts.get(category.slug);

        const active =
          selectedCategory === category.slug;

        return (
          <button
            key={category.id}
            type="button"

            className={
              `ls-job-category-card ${
                active ? "is-selected" : ""
              }`
            }

            aria-pressed={active}

            onClick={() => {
              onSelect?.(
                active ? "" : category.slug
              );
            }}
          >

            <span
              className="ls-job-category-icon"
              aria-hidden="true"
            >
              {categoryIcons[category.slug] || "💼"}
            </span>

            <h3>{category.name}</h3>

            <span className="ls-job-category-count">
              {Number.isInteger(count)
                ? `${count} ${count === 1 ? "job" : "jobs"}`
                : "Explore category"}
            </span>

          </button>
        );

      })}

    </div>
  );

}