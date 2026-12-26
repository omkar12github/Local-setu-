import React from "react";
import "../styles/searchHistory.css";

export default function SearchHistory({
  history,
  onSelect,
  onRemove,
  onClear
}) {

  const popular = [
    "Restaurant",
    "Hospital",
    "School",
    "Hotel",
    "Pharmacy",
    "Electrician",
    "Coaching",
    "Grocery"
  ];

  return (
    <section className="sh-container">

      {history.length > 0 && (
        <div className="sh-section">

          <div className="sh-heading">
            <h3>Recent searches</h3>

            <button
              type="button"
              onClick={onClear}
              className="sh-clear"
            >
              Clear history
            </button>
          </div>

          <div className="sh-tags">

            {history.map(item => (
              <div className="sh-recent" key={item}>

                <button
                  type="button"
                  onClick={() => onSelect(item)}
                >
                  &#8634; {item}
                </button>

                <button
                  type="button"
                  aria-label={"Remove " + item}
                  onClick={() => onRemove(item)}
                >
                  &times;
                </button>

              </div>
            ))}

          </div>
        </div>
      )}

      <div className="sh-section">

        <div className="sh-heading">
          <h3>Popular searches</h3>
        </div>

        <div className="sh-tags">

          {popular.map(item => (
            <button
              key={item}
              type="button"
              className="sh-popular"
              onClick={() => onSelect(item)}
            >
              &#8599; {item}
            </button>
          ))}

        </div>
      </div>
    </section>
  );
}