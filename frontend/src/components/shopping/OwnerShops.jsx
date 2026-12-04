import shoppingApi from "../../services/shoppingApi";

import {
  OwnerStatus,
  OwnerMessages,
  useOwnerAction,
} from "./OwnerShoppingShared";


export default function OwnerShops({
  business,
  shop,
  categories = [],
  onChanged,
}) {
  const action = useOwnerAction();

  const currentCategoryId = shop?.category?.id;

  async function handleSubmit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const data = {
      category: Number(form.get("category")),

      tagline: String(
        form.get("tagline") || ""
      ).trim(),

      established_year: form.get("established_year")
        ? Number(form.get("established_year"))
        : null,

      store_pickup_available:
        form.has("store_pickup_available"),

      home_delivery_available:
        form.has("home_delivery_available"),

      is_active: form.has("is_active"),
    };

    // Allow an existing inactive category to remain unchanged.
    if (
      shop &&
      data.category === Number(currentCategoryId)
    ) {
      delete data.category;
    }

    const saved = await action.run(
      () =>
        shop
          ? shoppingApi.updateShopProfile(shop.id, data)
          : shoppingApi.createShopProfile(business.id, data),

      shop
        ? "Shop profile updated."
        : "Shop profile created."
    );

    if (saved) onChanged();
  }

  return (
    <section className="os-panel">
      <div className="os-panel-heading">
        <div>
          <h2>{shop ? "Shop profile" : "Create shop profile"}</h2>
          <p>{business.business_name}</p>
        </div>

        <OwnerStatus
          status={shop?.business_status || business.status}
        />
      </div>

      <p className="os-note">
        Shop profile creation and significant profile changes
        may require the business to be approved again.
      </p>

      {shop?.business_review_note && (
        <p className="os-note">
          Review note: {shop.business_review_note}
        </p>
      )}

      <form
        key={shop?.updated_at || business.id}
        className="os-form"
        onSubmit={handleSubmit}
      >
        <fieldset disabled={action.busy}>

          <div className="os-form-grid">

            <label>
              Retail category

              <select
                name="category"
                defaultValue={currentCategoryId || ""}
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}

                {currentCategoryId &&
                  !categories.some(
                    (item) => item.id === currentCategoryId
                  ) && (
                    <option value={currentCategoryId}>
                      {shop.category.name} (inactive)
                    </option>
                  )}
              </select>
            </label>

            <label>
              Established year

              <input
                type="number"
                name="established_year"
                min="1"
                max={new Date().getFullYear()}
                defaultValue={shop?.established_year || ""}
                placeholder="Optional"
              />
            </label>

            <label className="os-full">
              Shop tagline

              <input
                name="tagline"
                maxLength={200}
                defaultValue={shop?.tagline || ""}
                placeholder="Tell customers about your store"
              />
            </label>

          </div>

          <div className="os-checkboxes">
            <label>
              <input
                type="checkbox"
                name="store_pickup_available"
                defaultChecked={
                  shop?.store_pickup_available ?? true
                }
              />
              Store pickup available
            </label>

            <label>
              <input
                type="checkbox"
                name="home_delivery_available"
                defaultChecked={
                  shop?.home_delivery_available ?? false
                }
              />
              Home delivery available
            </label>

            <label>
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={shop?.is_active ?? true}
              />
              Active shop profile
            </label>
          </div>

          <button type="submit" className="os-primary">
            {action.busy
              ? "Saving..."
              : shop
                ? "Update shop profile"
                : "Create shop profile"}
          </button>

        </fieldset>
      </form>

      <OwnerMessages action={action} />
    </section>
  );
}