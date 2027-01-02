import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { publicRequest } from "../services/publicApi.js";

import "../styles/businessCategoryFields.css";


export default function BusinessCategoryFields({
  initialCategory = "",
  onCategoryChange,
  initialSubcategories = [],
}) {

  const uid = useId();

  const wrapper = useRef(null);
  const searchInput = useRef(null);
  const trigger = useRef(null);

  const [categories, setCategories] = useState([]);

  const [category, setCategory] = useState(initialCategory);

  const [selected, setSelected] = useState(
    () => initialSubcategories.map(
      item => Number(item.id ?? item)
    )
  );

  const [query, setQuery] = useState("");

  const [open, setOpen] = useState(false);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);


  useEffect(() => {

    const controller = new AbortController();

    async function loadCategories() {

      setLoading(true);

      setError("");

      try {

        const result = await publicRequest(
          "businesses/public/categories/",
          controller.signal
        );

        if (
          !Array.isArray(result.categories) ||
          result.categories.length === 0
        ) {
          throw new Error("No categories available.");
        }

        if (!controller.signal.aborted) {
          setCategories(result.categories);
        }

      } catch (err) {

        if (!controller.signal.aborted) {

          setError(
            "Unable to load business categories."
          );

        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    }

    loadCategories();

    return () => controller.abort();

  }, [retry]);


  useEffect(() => {

    if (!open) return;

    searchInput.current?.focus();

    function closeOutside(event) {

      if (
        wrapper.current &&
        !wrapper.current.contains(event.target)
      ) {
        setOpen(false);
      }

    }

    document.addEventListener(
      "pointerdown",
      closeOutside
    );

    return () => document.removeEventListener(
      "pointerdown",
      closeOutside
    );

  }, [open]);


  const current = categories.find(
    item => item.code === category
  );

  const items = current?.subcategories || [];

  const validSelected = items.filter(
    item => selected.includes(item.id)
  );

  const keyword = query.trim().toLowerCase();

  const filtered = categories.filter(item => {

    return (
      item.display_name.toLowerCase().includes(keyword) ||
      item.code.toLowerCase().includes(keyword) ||
      item.subcategories.some(
        sub => sub.name.toLowerCase().includes(keyword)
      )
    );

  });


  function chooseCategory(item) {

    if (category !== item.code) {
      setSelected([]);
    }

    setCategory(item.code);

    if (category !== item.code) {
      onCategoryChange?.(item.code);
    }

    setQuery("");

    setOpen(false);

    trigger.current?.focus();

  }


  function toggleSubcategory(id) {

    setSelected(previous =>

      previous.includes(id)

        ? previous.filter(value => value !== id)

        : [...previous, id]

    );

  }


  return (

    <section
      className="ls-category-fields"
      ref={wrapper}
      onKeyDown={event => {

        if (event.key === "Escape" && open) {

          event.preventDefault();

          setOpen(false);

          trigger.current?.focus();

        }

      }}
      onBlur={event => {

        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setOpen(false);
        }

      }}
    >

      <input
        type="hidden"
        name="category"
        value={current?.code || ""}
      />

      {validSelected.map(item => (

        <input
          key={item.id}
          type="hidden"
          name="subcategory_ids"
          value={item.id}
        />

      ))}


      <label
        className="ls-category-label"
        htmlFor={`${uid}-category`}
      >
        Business Category
        <span> *</span>
      </label>


      {error ? (

        <div
          className="ls-category-error"
          role="alert"
        >

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setRetry(value => value + 1)}
          >
            Retry
          </button>

        </div>

      ) : (

        <div className="ls-category-dropdown">

          <button
            ref={trigger}
            type="button"
            id={`${uid}-category`}
            data-category-trigger=""
            className="ls-category-trigger"
            disabled={loading}
            aria-expanded={open}
            aria-controls={`${uid}-options`}
            onClick={() => {

              setQuery("");

              setOpen(value => !value);

            }}
          >

            <span>

              {loading
                ? "Loading categories..."
                : current?.display_name ||
                  "Select business category"}

            </span>

            <span aria-hidden="true">
              {open ? "\u25B2" : "\u25BC"}
            </span>

          </button>


          {open && (

            <div
              id={`${uid}-options`}
              className="ls-category-menu"
            >

              <input
                ref={searchInput}
                type="search"
                placeholder="Search category or service..."
                aria-label="Search business categories"
                autoComplete="off"
                value={query}
                onChange={event =>
                  setQuery(event.target.value)
                }
                onKeyDown={event => {

                  if (event.key === "Enter") {

                    event.preventDefault();

                    if (filtered.length === 1) {
                      chooseCategory(filtered[0]);
                    }

                  }

                  if (event.key === "ArrowDown") {

                    event.preventDefault();

                    wrapper.current
                      ?.querySelector(".ls-category-option")
                      ?.focus();

                  }

                }}
              />

              <div className="ls-category-options">

                {filtered.map(item => (

                  <button
                    key={item.id}
                    type="button"
                    className={
                      "ls-category-option" +
                      (category === item.code
                        ? " is-selected"
                        : "")
                    }
                    aria-pressed={category === item.code}
                    onClick={() => chooseCategory(item)}
                    onKeyDown={event => {

                      if (event.key === "ArrowDown") {

                        event.preventDefault();

                        event.currentTarget
                          .nextElementSibling?.focus();

                      }

                      if (event.key === "ArrowUp") {

                        event.preventDefault();

                        const previous =
                          event.currentTarget
                            .previousElementSibling;

                        if (previous) previous.focus();

                        else searchInput.current?.focus();

                      }

                    }}
                  >

                    <span>{item.display_name}</span>

                    <small>
                      {item.subcategories.length}
                    </small>

                  </button>

                ))}

                {!filtered.length && (

                  <p className="ls-category-empty">
                    No matching category found.
                  </p>

                )}

              </div>

            </div>

          )}

        </div>

      )}


      {current && (

        <fieldset className="ls-subcategory-section">

          <legend className="ls-category-label">
            Business Subcategories
            <span> *</span>
          </legend>

          <div className="ls-category-helper">

            <span>
              Select all services your business offers.
            </span>

            <strong aria-live="polite">
              {validSelected.length} selected
            </strong>

          </div>


          {validSelected.length > 0 && (

            <div className="ls-selected-chips">

              {validSelected.map(item => (

                <button
                  key={item.id}
                  type="button"
                  className="ls-selected-chip"
                  onClick={() =>
                    toggleSubcategory(item.id)
                  }
                  aria-label={`Remove ${item.name}`}
                >

                  {item.name}

                  <span aria-hidden="true">
                    &times;
                  </span>

                </button>

              ))}

            </div>

          )}


          <div className="ls-subcategory-grid">

            {items.map(item => {

              const checked = selected.includes(item.id);

              return (

                <label
                  key={item.id}
                  className={
                    "ls-subcategory-item" +
                    (checked ? " is-checked" : "")
                  }
                >

                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      toggleSubcategory(item.id)
                    }
                  />

                  <span>{item.name}</span>

                </label>

              );

            })}

          </div>

        </fieldset>

      )}

    </section>

  );

}
