import {
  useEffect,
  useRef,
  useState,
} from "react";

import { authenticatedRequest } from "../services/api.js";

import "../styles/adminBusinessCategories.css";


const CATEGORY_API = "admin/business-categories/";

const SUBCATEGORY_API = "admin/business-subcategories/";


function errorMessage(error) {

  const data = error?.data;

  if (typeof data?.detail === "string") {
    return data.detail;
  }

  if (data && typeof data === "object") {

    const first = Object.values(data).flat()[0];

    if (typeof first === "string") {
      return first;
    }

  }

  return error?.message || "Unable to complete the request.";

}


function sorted(items) {

  return [...items].sort((a, b) =>

    a.display_order - b.display_order ||

    (a.display_name || a.name).localeCompare(
      b.display_name || b.name
    )

  );

}


export default function AdminBusinessCategories() {

  const [categories, setCategories] = useState([]);

  const [selectedId, setSelectedId] = useState(null);

  const [search, setSearch] = useState("");

  const [subSearch, setSubSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [revision, setRevision] = useState(0);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [draft, setDraft] = useState(null);

  const [formError, setFormError] = useState("");

  const dialog = useRef(null);

  const saveLock = useRef(false);


  useEffect(() => {

    const controller = new AbortController();

    async function load() {

      setLoading(true);

      setError("");

      try {

        const result = await authenticatedRequest(
          CATEGORY_API,
          {
            signal: controller.signal,
          }
        );

        if (!Array.isArray(result)) {
          throw new Error("Invalid category response.");
        }

        if (controller.signal.aborted) return;

        const rows = sorted(result);

        setCategories(rows);

        setSelectedId(previous =>

          rows.some(item => item.id === previous)
            ? previous
            : rows[0]?.id ?? null

        );

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(errorMessage(err));
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    }

    load();

    return () => controller.abort();

  }, [revision]);


  useEffect(() => {

    if (draft && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }

  }, [draft]);


  const selected = categories.find(
    item => item.id === selectedId
  );

  const totalSubcategories = categories.reduce(
    (total, item) =>
      total + item.subcategories.length,
    0
  );

  const activeCount = categories.filter(
    item => item.is_active
  ).length;

  const keyword = search.trim().toLowerCase();

  const filtered = categories.filter(item =>

    item.display_name.toLowerCase().includes(keyword) ||

    item.code.toLowerCase().includes(keyword) ||

    item.subcategories.some(sub =>
      sub.name.toLowerCase().includes(keyword)
    )

  );

  const children = sorted(
    selected?.subcategories || []
  ).filter(item =>

    item.name.toLowerCase().includes(
      subSearch.trim().toLowerCase()
    )

  );


  function openEditor(type, item = null) {

    setMessage("");

    setError("");

    setFormError("");

    setDraft({
      type,
      id: item?.id || null,
      parent: selectedId,
      name: item?.display_name || item?.name || "",
      order: item?.display_order ?? (
        type === "category"
          ? categories.length + 1
          : (selected?.subcategories.length || 0) + 1
      ),
    });

  }


  function closeEditor() {

    if (saveLock.current) return;

    dialog.current?.close();

    setDraft(null);

    setFormError("");

  }


  function updateRows(type, record) {

    if (type === "category") {

      setCategories(previous => sorted([

        ...previous.filter(item =>
          item.id !== record.id
        ),

        record,

      ]));

      setSelectedId(record.id);

      setSearch("");

      setSubSearch("");

    } else {

      setCategories(previous =>

        previous.map(category => {

          if (category.id !== record.category) {
            return category;
          }

          return {
            ...category,

            subcategories: sorted([

              ...category.subcategories.filter(
                item => item.id !== record.id
              ),

              record,

            ]),
          };

        })

      );

      setSubSearch("");

    }

  }


  async function saveRecord(event) {

    event.preventDefault();

    if (!draft || saveLock.current) return;

    const name = draft.name.trim();

    if (name.length < 2) {

      setFormError("Enter at least two characters.");

      return;

    }

    const order = Number(draft.order);

    if (
      !Number.isInteger(order) ||
      order < 0 ||
      order > 100000
    ) {

      setFormError("Enter a valid display order.");

      return;

    }

    const isCategory = draft.type === "category";

    const endpoint = isCategory
      ? CATEGORY_API
      : SUBCATEGORY_API;

    const body = isCategory

      ? {
          display_name: name,
          display_order: order,
        }

      : {
          name,
          display_order: order,
          category: draft.parent,
        };

    saveLock.current = true;

    setSaving(true);

    setFormError("");

    setMessage("");

    try {

      const result = await authenticatedRequest(

        draft.id
          ? `${endpoint}${draft.id}/`
          : endpoint,

        {
          method: draft.id ? "PATCH" : "POST",
          body,
        }

      );

      updateRows(draft.type, result);

      setMessage(
        `${name} ${draft.id ? "updated" : "created"} successfully.`
      );

      dialog.current?.close();

      setDraft(null);

    } catch (err) {

      setFormError(errorMessage(err));

    } finally {

      saveLock.current = false;

      setSaving(false);

    }

  }


  async function toggleStatus(type, item) {

    if (saveLock.current) return;

    const name = item.display_name || item.name;

    const action = item.is_active
      ? "Disable"
      : "Enable";

    const warning = item.is_active

      ? `${action} "${name}"? It will no longer be available for new selections. Existing business assignments will be retained.`

      : `${action} "${name}"?`;

    if (!window.confirm(warning)) return;

    const endpoint = type === "category"
      ? CATEGORY_API
      : SUBCATEGORY_API;

    saveLock.current = true;

    setSaving(true);

    setMessage("");

    setError("");

    try {

      const result = await authenticatedRequest(
        `${endpoint}${item.id}/`,
        {
          method: "PATCH",
          body: {
            is_active: !item.is_active,
          },
        }
      );

      updateRows(type, result);

      setMessage(
        `${name} ${result.is_active ? "enabled" : "disabled"} successfully.`
      );

    } catch (err) {

      setError(errorMessage(err));

    } finally {

      saveLock.current = false;

      setSaving(false);

    }

  }


  const stats = [
    ["Total categories", categories.length],
    ["Subcategories", totalSubcategories],
    ["Active categories", activeCount],
    ["Disabled categories", categories.length - activeCount],
  ];


  return (

    <section className="ls-taxonomy">

      <div className="lscm-header">

        <div>

          <h1>Business Categories</h1>

          <p>
            Manage the categories and services available
            during business registration.
          </p>

        </div>

        <div className="lscm-actions">

          <button
            type="button"
            disabled={saving || loading}
            onClick={() => setRevision(value => value + 1)}
          >
            Refresh
          </button>

          <button
            type="button"
            className="lscm-primary"
            disabled={saving || loading}
            onClick={() => openEditor("category")}
          >
            + Add Category
          </button>

        </div>

      </div>


      {message && (

        <div className="lscm-success" role="status">
          {message}
        </div>

      )}

      {error && (

        <div className="lscm-error" role="alert">
          {error}
        </div>

      )}


      {loading ? (

        <div className="lscm-empty" role="status">
          Loading business categories...
        </div>

      ) : (

        <>

          <div className="lscm-stats">

            {stats.map(([label, value]) => (

              <article key={label}>

                <span>{label}</span>

                <strong>{value}</strong>

              </article>

            ))}

          </div>


          <div className="lscm-layout">

            <aside className="lscm-panel">

              <h2>Categories</h2>

              <input
                type="search"
                placeholder="Search categories or services"
                aria-label="Search categories or services"
                value={search}
                onChange={event =>
                  setSearch(event.target.value)
                }
              />

              <div className="lscm-list">

                {filtered.map(item => (

                  <button

                    key={item.id}

                    type="button"

                    disabled={saving}

                    className={
                      "lscm-category" +
                      (selectedId === item.id
                        ? " selected"
                        : "")
                    }

                    aria-pressed={selectedId === item.id}

                    onClick={() => {

                      setSelectedId(item.id);

                      setSubSearch("");

                      setMessage("");

                    }}

                  >

                    <span>

                      {item.display_name}

                      {!item.is_active && (
                        <small>Disabled</small>
                      )}

                    </span>

                    <strong>
                      {item.subcategories.length}
                    </strong>

                  </button>

                ))}

                {!filtered.length && (

                  <p className="lscm-empty">
                    No matching categories.
                  </p>

                )}

              </div>

            </aside>


            <div className="lscm-panel">

              {selected ? (

                <>

                  <div className="lscm-heading">

                    <div>

                      <h2>{selected.display_name}</h2>

                      <span
                        className={
                          selected.is_active
                            ? "lscm-active"
                            : "lscm-disabled"
                        }
                      >
                        {selected.is_active
                          ? "Active"
                          : "Disabled"}
                      </span>

                    </div>

                    <div className="lscm-actions">

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          openEditor("category", selected)
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        className={
                          selected.is_active
                            ? "lscm-danger"
                            : ""
                        }
                        onClick={() =>
                          toggleStatus("category", selected)
                        }
                      >
                        {selected.is_active
                          ? "Disable"
                          : "Enable"}
                      </button>

                    </div>

                  </div>


                  {!selected.is_active && (

                    <div className="lscm-notice">
                      This category is hidden from registration.
                      Enable it to add new subcategories.
                    </div>

                  )}


                  {selected.is_active &&
                    !selected.subcategories.some(
                      item => item.is_active
                    ) && (

                    <div className="lscm-notice">
                      Add or enable at least one subcategory
                      to make this category available during
                      registration.
                    </div>

                  )}


                  <div className="lscm-subheader">

                    <h3>
                      Subcategories
                      ({selected.subcategories.length})
                    </h3>

                    <button
                      type="button"
                      className="lscm-primary"
                      disabled={saving || !selected.is_active}
                      onClick={() =>
                        openEditor("subcategory")
                      }
                    >
                      + Add Subcategory
                    </button>

                  </div>


                  <input
                    type="search"
                    placeholder="Search subcategories"
                    aria-label="Search subcategories"
                    value={subSearch}
                    onChange={event =>
                      setSubSearch(event.target.value)
                    }
                  />


                  <div className="lscm-sublist">

                    {children.map(item => (

                      <article
                        className="lscm-row"
                        key={item.id}
                      >

                        <div>

                          <strong>{item.name}</strong>

                          <small>
                            Display order: {item.display_order}
                          </small>

                        </div>

                        <span
                          className={
                            item.is_active
                              ? "lscm-active"
                              : "lscm-disabled"
                          }
                        >

                          {item.is_active
                            ? "Active"
                            : "Disabled"}

                        </span>

                        <div className="lscm-actions">

                          <button
                            type="button"
                            disabled={saving}
                            aria-label={`Edit ${item.name}`}
                            onClick={() =>
                              openEditor("subcategory", item)
                            }
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            className={
                              item.is_active
                                ? "lscm-danger"
                                : ""
                            }
                            aria-label={
                              `${item.is_active
                                ? "Disable"
                                : "Enable"} ${item.name}`
                            }
                            onClick={() =>
                              toggleStatus("subcategory", item)
                            }
                          >

                            {item.is_active
                              ? "Disable"
                              : "Enable"}

                          </button>

                        </div>

                      </article>

                    ))}


                    {!children.length && (

                      <div className="lscm-empty">

                        {subSearch
                          ? "No matching subcategories."
                          : "No subcategories added yet."}

                      </div>

                    )}

                  </div>

                </>

              ) : (

                <div className="lscm-empty">
                  Select or create a category.
                </div>

              )}

            </div>

          </div>

        </>

      )}


      <dialog
        ref={dialog}
        className="lscm-dialog"
        aria-labelledby="lscm-dialog-title"
        onCancel={event => {

          event.preventDefault();

          closeEditor();

        }}
      >

        {draft && (

          <form onSubmit={saveRecord}>

            <h2 id="lscm-dialog-title">

              {draft.id ? "Edit " : "Add "}

              {draft.type === "category"
                ? "Category"
                : "Subcategory"}

            </h2>

            {draft.type === "subcategory" && (

              <p>
                Parent category: {selected?.display_name}
              </p>

            )}

            {formError && (

              <div className="lscm-error" role="alert">
                {formError}
              </div>

            )}

            <label htmlFor="lscm-name">
              Name *
            </label>

            <input
              id="lscm-name"
              value={draft.name}
              required
              minLength={2}
              maxLength={
                draft.type === "category"
                  ? 100
                  : 120
              }
              disabled={saving}
              placeholder={
                draft.type === "category"
                  ? "Enter category name"
                  : "Enter subcategory name"
              }
              onChange={event =>
                setDraft({
                  ...draft,
                  name: event.target.value,
                })
              }
            />

            <label htmlFor="lscm-order">
              Display order
            </label>

            <input
              type="number"
              id="lscm-order"
              min="0"
              max="100000"
              step="1"
              required
              disabled={saving}
              value={draft.order}
              onChange={event =>
                setDraft({
                  ...draft,
                  order: event.target.value,
                })
              }
            />

            <div className="lscm-actions">

              <button
                type="button"
                disabled={saving}
                onClick={closeEditor}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="lscm-primary"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : draft.id
                    ? "Save Changes"
                    : "Create"}

              </button>

            </div>

          </form>

        )}

      </dialog>

    </section>

  );

}
