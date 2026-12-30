import React from "react";
import "../styles/businessSubcategoryBadges.css";

export default function BusinessSubcategoryBadges({
  items = [],
  limit = 3,
  detailed = false,
}) {
  if (!Array.isArray(items)) return null;

  const unique = Array.from(
    new Map(
      items
        .filter(item =>
          item &&
          item.id != null &&
          typeof item.name === "string" &&
          item.name.trim()
        )
        .map(item => [String(item.id), item])
    ).values()
  );

  if (!unique.length) return null;

  const visible = detailed
    ? unique
    : unique.slice(0, limit);

  const remaining = unique.length - visible.length;

  return (
    <div
      className={
        "ls-subcategory-badges" +
        (detailed ? " ls-subcategory-detailed" : "")
      }
      role="list"
      aria-label="Business subcategories"
    >
      {visible.map(item => (
        <span
          key={item.id}
          className="ls-subcategory-pill"
          role="listitem"
        >
          <span
            className="ls-subcategory-dot"
            aria-hidden="true"
          />
          {item.name}
        </span>
      ))}

      {remaining > 0 && (
        <span
          className="ls-subcategory-more"
          role="listitem"
          title={unique.slice(limit).map(item => item.name).join(", ")}
          aria-label={
            "Additional subcategories: " +
            unique.slice(limit).map(item => item.name).join(", ")
          }
        >
          +{remaining} more
        </span>
      )}
    </div>
  );
}
