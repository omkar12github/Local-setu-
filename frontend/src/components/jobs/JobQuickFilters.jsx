import React from "react";

const QUICK_FILTERS = [
  {
    key: "employment_type",
    value: "full_time",
    label: "Full Time",
    icon: "💼",
  },
  {
    key: "employment_type",
    value: "part_time",
    label: "Part Time",
    icon: "⏱️",
  },
  {
    key: "work_mode",
    value: "remote",
    label: "Remote",
    icon: "🏠",
  },
  {
    key: "work_mode",
    value: "hybrid",
    label: "Hybrid",
    icon: "🌐",
  },
  {
    key: "employment_type",
    value: "internship",
    label: "Internship",
    icon: "🎓",
  },
  {
    key: "posted_within",
    value: "7",
    label: "Last 7 Days",
    icon: "📅",
  },
  {
    key: "posted_within",
    value: "1",
    label: "Today",
    icon: "⚡",
  },
];

export default function JobQuickFilters({
  filters,
  onChange,
  onReset,
}) {

  const activeCount = QUICK_FILTERS.filter(
    (item) => filters[item.key] === item.value
  ).length;

  function toggleFilter(item) {
    const active = filters[item.key] === item.value;

    onChange({
      ...filters,
      [item.key]: active
        ? item.key === "posted_within"
          ? ""
          : "all"
        : item.value,
    });
  }

  return (
    <section className="ls-quick-filter-panel">

      <div className="ls-quick-filter-heading">

        <div>
          <span className="ls-quick-filter-eyebrow">
            PERSONALIZE YOUR SEARCH
          </span>

          <h3>Quick Job Filters</h3>
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            className="ls-quick-clear"
            onClick={onReset}
          >
            Clear all ({activeCount})
          </button>
        )}

      </div>

      <div
        className="ls-quick-filter-list"
        role="group"
        aria-label="Quick job filters"
      >

        {QUICK_FILTERS.map((item) => {

          const active =
            filters[item.key] === item.value;

          return (
            <button
              key={`${item.key}-${item.value}`}
              type="button"
              aria-pressed={active}
              className={
                active
                  ? "ls-quick-chip active"
                  : "ls-quick-chip"
              }
              onClick={() => toggleFilter(item)}
            >
              <span aria-hidden="true">
                {item.icon}
              </span>

              {item.label}

              {active && (
                <span aria-hidden="true">✓</span>
              )}

            </button>
          );
        })}

      </div>

    </section>
  );
}