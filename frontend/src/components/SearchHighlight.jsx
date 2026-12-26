import React from "react";
import "../styles/searchExperience.css";

export default function SearchHighlight({
  text,
  search = ""
}) {

  const value = String(text ?? "");

  if (!search.trim()) {
    return value;
  }

  const words = [
    ...new Set(
      search.trim()
        .split(/\s+/)
        .filter(Boolean)
    )
  ]
    .slice(0, 10)
    .sort((a, b) => b.length - a.length);

  if (!words.length) return value;

  const escaped = words.map(word =>
    word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );

  const expression = new RegExp(
    "(" + escaped.join("|") + ")",
    "gi"
  );

  return value.split(expression).map((part, index) =>
    index % 2 === 1 ? (
      <mark
        className="sx-highlight"
        key={index}
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={index}>
        {part}
      </React.Fragment>
    )
  );
}