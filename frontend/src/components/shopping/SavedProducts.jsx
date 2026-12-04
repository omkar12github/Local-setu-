import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import shoppingApi from "../../services/shoppingApi";
import ProductCard from "./ProductCard";

import {
  useShoppingResource,
  useOwnerAction,
  OwnerState,
  OwnerMessages,
  DetailPagination,
} from "./OwnerShoppingShared";


export default function SavedProducts() {
  const [page, setPage] = useState(1);

  const action = useOwnerAction();

  const load = useCallback(
    (signal) =>
      shoppingApi.getSavedProducts({
        page,
        pageSize: 12,
        signal,
      }),
    [page]
  );

  const resource = useShoppingResource(load);
  const items = resource.data?.saved_products || [];

  async function remove(product) {
    const removed = await action.run(
      () => shoppingApi.removeSavedProduct(product.id),
      "Product removed from your favourites."
    );

    if (removed) {
      setPage(1);
      resource.retry();
    }
  }

  return (
    <section className="os-panel">

      <div className="os-panel-heading">
        <div>
          <h2>Saved products</h2>

          <p>
            Keep your favourite local products in one place.
          </p>
        </div>

        <Link className="os-primary" to="/shopping/products">
          Explore products →
        </Link>
      </div>

      <OwnerMessages action={action} />
      <OwnerState resource={resource} />

      {!resource.loading && !resource.error && (
        <>
          {items.length === 0 ? (
            <div className="os-empty">
              <h2>No available saved products</h2>
              <p>
                Save products from their individual product pages.
              </p>
            </div>
          ) : (
            <div className="as-saved-grid">
              {items.map(({ id, product }) => (
                <div className="as-saved-item" key={id}>
                  <ProductCard
                    product={product}
                    to={`/shopping/products/${product.id}`}
                  />

                  <button
                    type="button"
                    className="os-danger"
                    disabled={action.busy}
                    onClick={() => remove(product)}
                  >
                    Remove from favourites
                  </button>
                </div>
              ))}
            </div>
          )}

          <DetailPagination
            page={page}
            data={resource.data}
            onChange={setPage}
          />
        </>
      )}

      <p className="os-note">
        Products that become inactive or unpublished
        are hidden from this list.
      </p>

    </section>
  );
}