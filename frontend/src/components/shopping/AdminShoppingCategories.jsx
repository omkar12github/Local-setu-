import { useCallback, useState } from "react";
import adminShoppingApi from "../../services/adminShoppingApi";

import {
  useShoppingResource,
  useOwnerAction,
  OwnerMessages,
  OwnerState,
  DetailPagination,
} from "./OwnerShoppingShared";


function CategoryForm({ category, onSaved, onCancel }) {
  const action = useOwnerAction();

  async function submit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const data = {
      name: String(form.get("name")).trim(),
      icon: String(form.get("icon")).trim(),
      description: String(form.get("description")).trim(),
      sort_order: Number(form.get("sort_order")),
      is_active: form.has("is_active"),
    };

    if (!category) {
      data.slug = String(form.get("slug")).trim();
    }

    const saved = await action.run(() =>
      category
        ? adminShoppingApi.updateCategory(
            category.id,
            data,
            category.updated_at
          )
        : adminShoppingApi.createCategory(data)
    );

    if (saved) onSaved();
  }

  return (
    <section className="os-panel">
      <div className="os-panel-heading">
        <h2>{category ? "Edit category" : "New category"}</h2>

        <button
          type="button"
          disabled={action.busy}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      <form className="os-form" onSubmit={submit}>
        <fieldset disabled={action.busy}>
          <div className="os-form-grid">

            <label>
              Category name *
              <input
                name="name"
                maxLength={100}
                required
                defaultValue={category?.name || ""}
              />
            </label>

            <label>
              Slug *
              <input
                name="slug"
                required
                readOnly={Boolean(category)}
                maxLength={100}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                defaultValue={category?.slug || ""}
                placeholder="fashion-clothing"
              />
            </label>

            <label>
              Icon
              <input
                name="icon"
                maxLength={50}
                defaultValue={category?.icon || "store"}
              />
            </label>

            <label>
              Display order
              <input
                name="sort_order"
                type="number"
                min="0"
                max="32767"
                required
                defaultValue={category?.sort_order ?? 0}
              />
            </label>

            <label className="os-full">
              Description
              <textarea
                name="description"
                rows={4}
                maxLength={500}
                defaultValue={category?.description || ""}
              />
            </label>

          </div>

          <div className="os-checkboxes">
            <label>
              <input
                name="is_active"
                type="checkbox"
                defaultChecked={category?.is_active ?? true}
              />
              Active category
            </label>
          </div>

          <p className="os-note">
            Deactivating a category hides its associated shops,
            products and offers from public shopping pages.
          </p>

          <OwnerMessages action={action} />

          <button type="submit" className="os-primary">
            {action.busy ? "Saving..." : "Save category"}
          </button>
        </fieldset>
      </form>
    </section>
  );
}


export default function AdminShoppingCategories({ onChanged }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("all");
  const [editor, setEditor] = useState(null);
  const [message, setMessage] = useState("");

  const action = useOwnerAction();

  const load = useCallback(
    (signal) =>
      adminShoppingApi.getCategories({
        page,
        pageSize: 12,
        search,
        active,
        signal,
      }),
    [page, search, active]
  );

  const resource = useShoppingResource(load);
  const categories = resource.data?.categories || [];

  function refresh() {
    resource.retry();
    onChanged?.();
  }

  async function toggleCategory(category) {
    if (
      !window.confirm(
        `${category.is_active ? "Deactivate" : "Activate"} "${category.name}"?`
      )
    ) return;

    const saved = await action.run(
      () =>
        adminShoppingApi.updateCategory(
          category.id,
          { is_active: !category.is_active },
          category.updated_at
        ),
      "Category status updated."
    );

    if (saved) {
      setEditor(null);
      setPage(1);
      refresh();
    }
  }

  return (
    <div className="os-stack">
      <section className="os-panel">

        <div className="os-panel-heading">
          <div>
            <h2>Retail categories</h2>
            <p>Manage the platform's shopping categories.</p>
          </div>

          <button
            type="button"
            className="os-primary"
            disabled={action.busy}
            onClick={() => setEditor({ category: null })}
          >
            + Add category
          </button>
        </div>

        <div className="os-toolbar">
          <input
            type="search"
            aria-label="Search categories"
            placeholder="Search categories..."
            value={search}
            maxLength={100}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />

          <select
            aria-label="Category status"
            value={active}
            onChange={(event) => {
              setPage(1);
              setActive(event.target.value);
            }}
          >
            <option value="all">All categories</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button type="button" onClick={refresh}>
            Refresh
          </button>
        </div>

        {message && <p className="os-success">{message}</p>}

        <OwnerMessages action={action} />
        <OwnerState resource={resource} />

        {!resource.loading && !resource.error && (
          <>
            {categories.length === 0 ? (
              <div className="os-empty">
                No matching categories.
              </div>
            ) : (
              <div className="os-table-wrap">
                <table className="os-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Slug</th>
                      <th>Order</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {categories.map((category) => (
                      <tr key={category.id}>
                        <td><strong>{category.name}</strong></td>
                        <td>{category.slug}</td>
                        <td>{category.sort_order}</td>
                        <td>
                          <span className={`os-status ${
                            category.is_active
                              ? "os-approved"
                              : "os-rejected"
                          }`}>
                            {category.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="os-actions">
                            <button
                              type="button"
                              disabled={action.busy}
                              onClick={() => setEditor({ category })}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={action.busy}
                              onClick={() => toggleCategory(category)}
                            >
                              {category.is_active
                                ? "Deactivate"
                                : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <DetailPagination
              page={page}
              data={resource.data}
              onChange={setPage}
            />
          </>
        )}
      </section>

      {editor && (
        <CategoryForm
          key={editor.category?.id || "new"}
          category={editor.category}
          onCancel={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setMessage("Category saved successfully.");
            setPage(1);
            refresh();
          }}
        />
      )}
    </div>
  );
}