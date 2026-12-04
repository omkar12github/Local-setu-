import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";

import shoppingApi from "../../services/shoppingApi";

import ProductGallery from "../../components/shopping/ProductGallery";
import ProductCard, {
  formatShoppingPrice,
} from "../../components/shopping/ProductCard";

import EnquiryForm from "../../components/shopping/EnquiryForm";
import SaveProductButton from "../../components/shopping/SaveProductButton";

import {
  useShoppingResource,
  DetailState,
} from "../../components/shopping/ShoppingDetailShared";

import "../../styles/shopping.css";
import "../../styles/shoppingDetails.css";


const stockLabels = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  on_request: "Available on request",
};


function ProductProfile({ productId }) {
  const loadProduct = useCallback(
    (signal) =>
      shoppingApi.getProduct(productId, { signal }),
    [productId]
  );

  const resource = useShoppingResource(loadProduct);

  const product = resource.data?.product;

  const relatedProducts =
    resource.data?.related_products || [];

  if (resource.loading || resource.error || !product) {
    return (
      <main className="ls-shopping ls-detail-page">
        <div className="ls-shop-container ls-detail-content">
          <DetailState
            loading={resource.loading}
            error={resource.error}
            empty="This product is no longer available."
            onRetry={resource.retry}
          />
        </div>
      </main>
    );
  }

  const originalPrice = Number(product.price);

  const sellingPrice = Number(
    product.selling_price ??
    product.discounted_price ??
    product.price
  );

  const hasDiscount =
    Number.isFinite(originalPrice) &&
    Number.isFinite(sellingPrice) &&
    sellingPrice < originalPrice;

  const savings = hasDiscount
    ? originalPrice - sellingPrice
    : 0;

  return (
    <main className="ls-shopping ls-detail-page">
      <div className="ls-shop-container ls-detail-content">

        {/* BREADCRUMB */}

        <nav
          className="ls-detail-breadcrumb"
          aria-label="Breadcrumb"
        >
          <Link to="/">Home</Link>
          <span>/</span>

          <Link to="/shopping">Shopping</Link>
          <span>/</span>

          <Link to="/shopping/products">
            Products
          </Link>
          <span>/</span>

          <span>{product.name}</span>
        </nav>


        {/* PRODUCT MAIN CONTENT */}

        <section className="ls-detail-product-layout">

          {/* IMAGE GALLERY */}

          <ProductGallery
            key={product.id}
            images={product.images || []}
            productName={product.name}
          />


          {/* PRODUCT INFORMATION */}

          <div className="ls-detail-product-info">
            <span className="ls-shop-eyebrow">
              {product.category_name || "LOCAL PRODUCT"}
            </span>

            <h1>{product.name}</h1>

            <Link
              to={`/shopping/shops/${product.shop_id}`}
              className="ls-detail-shop-link"
            >
              🏪 {product.shop_name} →
            </Link>

            <p className="ls-shop-location">
              📍 {[product.town, product.district]
                .filter(Boolean)
                .join(", ")}
            </p>

            <div className="ls-detail-price">
              <strong>
                {formatShoppingPrice(sellingPrice)}
              </strong>

              {hasDiscount && (
                <>
                  <del>
                    {formatShoppingPrice(originalPrice)}
                  </del>

                  <span>
                    {product.discount_percentage}% OFF
                  </span>
                </>
              )}
            </div>

            {hasDiscount && (
              <p className="ls-detail-savings">
                Listed savings: {formatShoppingPrice(savings)}
              </p>
            )}

            <span
              className={`ls-shop-stock ${
                product.stock_status || "on_request"
              }`}
            >
              {stockLabels[product.stock_status] ||
                "Check availability"}
            </span>

            <div className="ls-detail-divider" />

            <h3>Product information</h3>

            <p className="ls-detail-description">
              {product.description ||
                "No additional description provided."}
            </p>

            <dl className="ls-detail-specifications">
              <dt>Brand</dt>
              <dd>{product.brand || "Not specified"}</dd>

              <dt>Product type</dt>
              <dd>{product.product_type || "Not specified"}</dd>

              <dt>Category</dt>
              <dd>{product.category_name}</dd>

              <dt>Retailer</dt>
              <dd>{product.shop_name}</dd>
            </dl>

            <div className="ls-detail-actions">
              <a
                href="#product-enquiry"
                className="ls-detail-primary"
              >
                Send enquiry →
              </a>

              <SaveProductButton productId={product.id} />
            </div>

            <p className="ls-detail-note">
              This is a local product catalogue.
              Online checkout and payment are not available.
            </p>
          </div>
        </section>


        {/* CUSTOMER ENQUIRY */}

        <div className="ls-detail-enquiry-section">
          <EnquiryForm
            shopId={product.shop_id}
            productId={product.id}
          />
        </div>


        {/* RELATED PRODUCTS */}

        {relatedProducts.length > 0 && (
          <section className="ls-shop-section">
            <div className="ls-shop-section-heading">
              <div>
                <span className="ls-shop-eyebrow">
                  YOU MAY ALSO EXPLORE
                </span>

                <h2>Related products</h2>

                <p>
                  Discover more products from local retailers.
                </p>
              </div>

              <Link
                to="/shopping/products"
                className="ls-shop-outline-button"
              >
                All products →
              </Link>
            </div>

            <div className="ls-shop-product-grid">
              {relatedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  to={`/shopping/products/${item.id}`}
                />
              ))}
            </div>
          </section>
        )}

        <p className="ls-shop-disclaimer">
          Confirm current prices and availability through
          the retailer's enquiry form.
        </p>
      </div>
    </main>
  );
}

export default function ProductDetails() {
  const { productId } = useParams();

  return (
    <ProductProfile
      key={productId}
      productId={productId}
    />
  );
}