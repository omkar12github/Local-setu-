import { useCallback, useState } from "react";

import adminJobsApi from "../../services/adminJobsApi";

import JobStatus from "./JobStatus";

import {
  useJobData,
  JobError,
  JobEmpty,
} from "./JobShared";


function CategoryForm({ category, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: category?.name || "",
    slug: category?.slug || "",
    icon: category?.icon || "briefcase-business",
    description: category?.description || "",
    sort_order: category?.sort_order ?? 0,
    is_active: category?.is_active ?? true,
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    if (
      category &&
      category.is_active !== form.is_active &&
      !window.confirm(
        form.is_active
          ? "Activate this category? Previously approved eligible listings may become public again."
          : "Deactivate this category? Its listings will be hidden from the public directory."
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");

    const payload = {
      ...form,
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      sort_order: Number(form.sort_order),
    };

    try {
      if (category) {
        delete payload.slug;

        await adminJobsApi.updateCategory(
          category.id,
          payload,
          category.updated_at
        );
      } else {
        await adminJobsApi.createCategory(payload);
      }

      onSaved();

    } catch (err) {
      setError(
        err.status === 409
          ? "Category changed. Cancel and reload before editing."
          : err.message || "Unable to save category."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ls-ej-panel" onSubmit={submit}>

      <div className="ls-ej-panel-heading">
        <h3>
          {category ? "Edit Job Category" : "Create Job Category"}
        </h3>

        <button
          type="button"
          className="ls-ej-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>

      <fieldset className="ls-ej-fieldset" disabled={busy}>

        <div className="ls-ej-form-grid">

          <label className="ls-ej-field">
            Category name
            <input
              name="name"
              value={form.name}
              onChange={change}
              maxLength={100}
              required
            />
          </label>

          <label className="ls-ej-field">
            Category slug
            <input
              name="slug"
              value={form.slug}
              onChange={change}
              pattern="[a-z0-9_-]+"
              maxLength={100}
              readOnly={Boolean(category)}
              required
            />
          </label>

          <label className="ls-ej-field">
            Icon name
            <input
              name="icon"
              value={form.icon}
              onChange={change}
            />
          </label>

          <label className="ls-ej-field">
            Display order
            <input
              name="sort_order"
              type="number"
              min="0"
              max="32767"
              value={form.sort_order}
              onChange={change}
              required
            />
          </label>

          <label className="ls-ej-field ls-ej-span-2">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              maxLength={500}
              rows={4}
            />
          </label>

          <label className="ls-ej-checkbox">
            <input
              name="is_active"
              type="checkbox"
              checked={form.is_active}
              onChange={change}
            />
            Active category
          </label>

        </div>

      </fieldset>

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      <div className="ls-ej-actions">
        <button
          type="submit"
          className="ls-ej-primary"
          disabled={busy}
        >
          {busy ? "Saving..." : "Save Category"}
        </button>
      </div>

    </form>
  );
}


export default function AdminJobCategories() {
  const [editor, setEditor] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(
    (signal) => adminJobsApi.getCategories(signal),
    []
  );

  const state = useJobData(load);

  const categories = state.data?.categories || [];

  const filtered = categories.filter((item) =>
    `${item.name} ${item.slug}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  if (editor !== null) {
    return (
      <CategoryForm
        key={editor === "new" ? "new" : editor.id}
        category={editor === "new" ? null : editor}
        onCancel={() => {
          setEditor(null);
          state.retry();
        }}
        onSaved={() => {
          setEditor(null);
          setMessage("Category saved successfully.");
          state.retry();
        }}
      />
    );
  }

  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">
          <div>
            <h3>Job Categories</h3>
            <p>Manage employment directory categories.</p>
          </div>

          <button
            type="button"
            className="ls-ej-primary"
            onClick={() => {
              setMessage("");
              setEditor("new");
            }}
          >
            + Add Category
          </button>
        </div>

        <label className="ls-ej-field">
          Search categories
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Category name or slug"
          />
        </label>

      </section>

      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      {state.loading ? (
        <p role="status">Loading categories...</p>
      ) : state.error ? (
        <JobError
          message={state.error}
          onRetry={state.retry}
        />
      ) : filtered.length ? (

        <section className="ls-ej-panel ls-ej-table-wrapper">

          <table className="ls-ej-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Slug</th>
                <th>Order</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((category) => (
                <tr key={category.id}>

                  <td>#{category.id}</td>

                  <td>{category.name}</td>

                  <td>{category.slug}</td>

                  <td>{category.sort_order}</td>

                  <td>
                    <JobStatus
                      status={
                        category.is_active
                          ? "active"
                          : "inactive"
                      }
                    />
                  </td>

                  <td>
                    <button
                      type="button"
                      className="ls-ej-secondary"
                      onClick={() => {
                        setMessage("");
                        setEditor(category);
                      }}
                    >
                      Edit Category
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>

        </section>

      ) : (
        <JobEmpty
          title="No categories found"
          message="Create a category or change your search."
        />
      )}

    </div>
  );
}