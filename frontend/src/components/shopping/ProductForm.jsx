import { useState } from "react";
import shoppingApi from "../../services/shoppingApi";

import {
  useOwnerAction,
  OwnerMessages,
} from "./OwnerShoppingShared";


export default function ProductForm({
  shopId,
  product,
  onSaved,
  onCancel,
}) {
  const action = useOwnerAction();

  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    const form = new FormData(event.currentTarget);

    const data = {
      name: String(form.get("name")).trim(),
      product_type: String(form.get("product_type")).trim(),
      brand: String(form.get("brand")).trim(),
      sku: String(form.get("sku")).trim(),
      description: String(form.get("description")).trim(),

      price: String(form.get("price")),

      discounted_price:
        form.get("discounted_price") || null,

      stock_status: form.get("stock_status"),

      is_active: form.has("is_active"),
    };

    if (!data.name) {
      setError("Product name is required.");
      return;
    }

    if (
      data.discounted_price !== null &&
      Number(data.discounted_price) > Number(data.price)
    ) {
      setError("Discounted price cannot exceed the original price.");
      return;
    }

    let savedProduct;

    const saved = await action.run(async () => {
      const response = product
        ? await shoppingApi.updateProduct(product.id, data)
        : await shoppingApi.createProduct({
            ...data,
            shop_id: shopId,
          });

      savedProduct = response.product;
    });

    if (saved) {
      onSaved(savedProduct);
    }
  }

  return (
    <section className="os-panel">

      <div className="os-panel-heading">
        <h2>{product ? "Edit product" : "Add new product"}</h2>

        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <p className="os-note">
        New products and meaningful product changes
        require administrator approval.
      </p>

      <form className="os-form" onSubmit={handleSubmit}>
        <fieldset disabled={action.busy}>

          <div className="os-form-grid">

            <label className="os-full">
              Product name *
              <input
                name="name"
                required
                maxLength={200}
                defaultValue={product?.name || ""}
              />
            </label>

            <label>
              Product type
              <input
                name="product_type"
                maxLength={100}
                defaultValue={product?.product_type || ""}
              />
            </label>

            <label>
              Brand
              <input
                name="brand"
                maxLength={100}
                defaultValue={product?.brand || ""}
              />
            </label>

            <label>
              SKU / Product code
              <input
                name="sku"
                maxLength={100}
                defaultValue={product?.sku || ""}
              />
            </label>

            <label>
              Stock availability
              <select
                name="stock_status"
                defaultValue={
                  product?.stock_status || "in_stock"
                }
              >
                <option value="in_stock">In stock</option>
                <option value="out_of_stock">Out of stock</option>
                <option value="on_request">On request</option>
              </select>
            </label>

            <label>
              Original price (₹) *
              <input
                type="number"
                name="price"
                min="0"
                max="9999999999.99"
                step="0.01"
                required
                defaultValue={product?.price ?? ""}
              />
            </label>

            <label>
              Discounted price (₹)
              <input
                type="number"
                name="discounted_price"
                min="0"
                max="9999999999.99"
                step="0.01"
                defaultValue={product?.discounted_price ?? ""}
              />
            </label>

            <label className="os-full">
              Product description
              <textarea
                name="description"
                rows={5}
                maxLength={3000}
                defaultValue={product?.description || ""}
              />
            </label>

          </div>

          <div className="os-checkboxes">
            <label>
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={product?.is_active ?? true}
              />
              Active product
            </label>
          </div>

          {error && <p className="os-error">{error}</p>}

          <OwnerMessages action={action} />

          <button type="submit" className="os-primary">
            {action.busy
              ? "Saving..."
              : product
                ? "Update product"
                : "Create product"}
          </button>

        </fieldset>
      </form>
    </section>
  );
}