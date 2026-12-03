
import { useState } from "react";

import { publicImageUrl } from "../services/imageApi.js";

import "../styles/businessImages.css";


// ==========================================
// SAFE IMAGE COMPONENT
// ==========================================

function BusinessPhoto({ src, alt, className }) {

  const [failed, setFailed] = useState(false);

  if (!src || failed) {

    return (

      <div className={`bi-placeholder ${className || ""}`}>

        <span>🖼️</span>

        <p>Image unavailable</p>

      </div>

    );
  }

  return (

    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />

  );
}


// ==========================================
// PUBLIC BUSINESS PHOTOGRAPHS
// ==========================================

export default function BusinessPhotos({
  business,
  mode = "gallery",
}) {

  if (!business) return null;

  const images = business.images || {};

  const businessName =
    business.business_name || business.name || "Business";

  const logo = publicImageUrl(images.logo);

  const cover = publicImageUrl(images.cover);


// ==========================================
// BUSINESS COVER AND LOGO
// ==========================================

  if (mode === "cover") {

    if (!logo && !cover) return null;

    return (

      <section
        className="bi-public-cover"
        aria-label="Business cover and logo"
      >

        {/* COVER PHOTOGRAPH */}

        {cover && (

          <BusinessPhoto
            key={cover}
            className="bi-cover-photo"
            src={cover}
            alt={`${businessName} cover photograph`}
          />

        )}


        {/* BUSINESS LOGO */}

        {logo && (

          <BusinessPhoto
            key={logo}
            className={`bi-public-logo ${
              cover ? "with-cover" : ""
            }`}
            src={logo}
            alt={`${businessName} logo`}
          />

        )}

      </section>

    );
  }


// ==========================================
// BUSINESS GALLERY IMAGES
// ==========================================

  const gallery = [1, 2, 3, 4]

    .map((number) => ({

      id: number,

      url: publicImageUrl(
        images[`gallery${number}`]
      ),

    }))

    .filter((image) => Boolean(image.url));


  if (!gallery.length) return null;


// ==========================================
// PUBLIC BUSINESS GALLERY
// ==========================================

  return (

    <section
      className="bi-public-gallery"
      aria-label="Business photo gallery"
    >

      {/* GALLERY HEADING */}

      <div className="bi-heading">

        <div>

          <h2>Business Gallery</h2>

          <p>

            Discover more about {businessName}
            through its photographs.

          </p>

        </div>

        <span className="bi-photo-count">

          {gallery.length}{" "}

          {gallery.length === 1
            ? "Photograph"
            : "Photographs"}

        </span>

      </div>


      {/* GALLERY GRID */}

      <div className="bi-gallery-grid">

        {gallery.map((image) => (

          <a
            key={image.id}
            href={image.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${businessName} photograph ${image.id}`}
          >

            <BusinessPhoto
              key={image.url}
              src={image.url}
              alt={`${businessName} gallery photograph ${image.id}`}
            />

          </a>

        ))}

      </div>

    </section>

  );
}
