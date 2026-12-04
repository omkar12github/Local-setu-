import { useCallback, useState } from "react";

import shoppingApi from "../../services/shoppingApi";

import ProductForm from "./ProductForm";
import ProductImageManager from "./ProductImageManager";

import {
  formatShoppingPrice,
} from "./ProductCard";

import {
  useShoppingResource,
  useOwnerAction,
  OwnerMessages,
  OwnerState,
  OwnerStatus,
  DetailPagination,
} from "./OwnerShoppingShared";


export default function OwnerProducts({ shopId }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [editor, setEditor] = useState(null);
  const [imageProduct, setImageProduct] = useState(null);
  const [message, setMessage] = useState("");

  const action = useOwnerAction();

  const load = useCallback(
    () =>
      shoppingApi.getOwnerProducts({
        shopId,
        page,
        pageSize: 12,
        search,
        status,
      }),

    [shopId, page, search, status]
  );

  const loadStats = useCallback(
    () => shoppingApi.getOwnerProductStatistics(shopId),
    [shopId]
  );

  const resource = useShoppingResource(load);
  const statistics = useShoppingResource(loadStats);

  const products = resource.data?.products || [];
  const stats = statistics.data?.statistics;

  function refresh() {
    resource.retry();
    statistics.retry();
  }

  async function deleteProduct(product) {
    if (
      !window.confirm(
        `Permanently delete "${product.name}" and its photographs?`
      )
    ) {
      return;
    }

    const deleted = await action.run(
      () => shoppingApi.deleteProduct(product.id),
      "Product deleted."
    );

    if (deleted) {
      setEditor(null);
      setImageProduct(null);
      setPage(1);
      refresh();
    }
  }

  function handleSaved(product) {
    const wasNew = editor?.mode === "create";

    setEditor(null);

    setMessage(
      wasNew
        ? "Product created. You can now upload photographs."
        : "Product updated successfully."
    );

    if (wasNew && product?.id) {
      setImageProduct(product);
    }

    setPage(1);
    refresh();
  }

  return (
    <div className="os-stack">

      <section className="os-panel">

        <div className="os-panel-heading">
          <div>
            <h2>Product catalogue</h2>
            <p>Manage your shop's products and approval status.</p>
          </div>

          <button
            type="button"
            className="os-primary"
            onClick={() => {
              setImageProduct(null);
              setEditor({ mode: "create" });
            }}
          >
            + Add product
          </button>
        </div>

        {stats && (
          <div className="os-stats">
            {[
              ["Total products", stats.total],
              ["Approved", stats.approved],
              ["Pending", stats.pending],
              ["Rejected", stats.rejected],
            ].map(([label, value]) => (
              <div key={label}>
                <small>{label}</small>
                <strong>{value ?? "—"}</strong>
              </div>
            ))}
          </div>
        )}

        {message && (
          <p className="os-success" role="status">
            {message}
          </p>
        )}

        <OwnerMessages action={action} />

        <div className="os-toolbar">
          <input
            type="search"
            aria-label="Search your products"
            placeholder="Search products..."
            value={search}
            maxLength={100}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />

          <select
            aria-label="Filter approval status"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          >
            <option value="all">All statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>

          <button type="button" onClick={refresh}>
            Refresh
          </button>
        </div>

        <OwnerState resource={resource} />

        {!resource.loading && !resource.error && (
          <>
            {products.length === 0 ? (
              <div className="os-empty">
                No matching products. Add your first product.
              </div>
            ) : (
              <div className="os-table-wrap">

                <table className="os-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Approval</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>

                        <td>
                          <strong>{product.name}</strong>

                          <small>
                            SKU: {product.sku || "—"}
                          </small>

                          <small>
                            {product.is_active ? "Active" : "Inactive"}
                          </small>

                          {product.moderation_note && (
                            <small className="os-review-note">
                              {product.moderation_note}
                            </small>
                          )}
                        </td>

                        <td>
                          {formatShoppingPrice(product.selling_price)}

                          {product.discounted_price != null &&
                            Number(product.discounted_price) <
                            Number(product.price) && (
                              <small>
                                <del>
                                  {formatShoppingPrice(product.price)}
                                </del>
                              </small>
                            )}
                        </td>

                        <td>
                          {product.stock_label ||
                            product.stock_status}
                        </td>

                        <td>
                          <OwnerStatus status={product.status} />
                        </td>

                        <td>
                          <div className="os-actions">
                            <button
                              type="button"
                              disabled={action.busy}
                              onClick={() => {
                                setImageProduct(null);

                                setEditor({
                                  mode: "edit",
                                  product,
                                });
                              }}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={action.busy}
                              onClick={() => {
                                setEditor(null);
                                setImageProduct(product);
                              }}
                            >
                              Images
                            </button>

                            <button
                              type="button"
                              className="os-danger"
                              disabled={action.busy}
                              onClick={() => deleteProduct(product)}
                            >
                              Delete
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
        <ProductForm
          key={editor.product?.id || "new"}
          shopId={shopId}
          product={editor.product}
          onCancel={() => setEditor(null)}
          onSaved={handleSaved}
        />
      )}

      {imageProduct && (
        <ProductImageManager
          key={imageProduct.id}
          productId={imageProduct.id}
          onClose={() => setImageProduct(null)}
          onChanged={refresh}
        />
      )}

    </div>
  );
}