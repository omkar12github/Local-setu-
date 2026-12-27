
import { publicImageUrl } from "../services/imageApi.js";

function cleanText(value, limit = 160) {
  const text = String(value || "")
    .replace(/\s+/g, " ")
    .trim();

  if (text.length <= limit) {
    return text;
  }

  return text.slice(0, limit - 1).trimEnd() + "?";
}

function validPublicImage(path) {
  if (!path) return "";

  const image = publicImageUrl(path);

  if (!image) return "";

  try {
    const url = new URL(image);

    if (url.protocol !== "https:") return "";

    if (
      ["localhost", "127.0.0.1", "[::1]"].includes(
        url.hostname
      )
    ) {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

export function applyBusinessSEO(business, canonicalUrl) {
  const name = cleanText(business.business_name, 200);
  const town = cleanText(business.town, 100);
  const district = cleanText(business.district, 100);
  const category = cleanText(business.category, 100);

  if (!name || !canonicalUrl) {
    return () => {};
  }

  const place = [town, district]
    .filter(Boolean)
    .join(", ");

  const title =
    `${name}${place ? " in " + place : ""} | LocalSetu`;

  const introduction = [
    name,
    category,
    place,
    "Jharkhand"
  ].filter(Boolean).join(" - ");

  const description = cleanText(
    `${introduction}. ${
      business.description ||
      "Discover business information, customer reviews and opening hours on LocalSetu."
    }`,
    160
  );

  const image =
    validPublicImage(business.images?.cover) ||
    validPublicImage(business.images?.gallery1) ||
    validPublicImage(business.images?.logo);

  const restore = [];

  function setMeta(attribute, key, value) {
    let element = document.head.querySelector(
      `meta[${attribute}="${key}"]`
    );

    const existed = Boolean(element);

    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, key);
      document.head.appendChild(element);
    }

    const previous = element.getAttribute("content");

    element.setAttribute("content", String(value));

    restore.push(() => {
      if (!existed) {
        element.remove();
      } else if (previous === null) {
        element.removeAttribute("content");
      } else {
        element.setAttribute("content", previous);
      }
    });
  }

  const previousTitle = document.title;

  document.title = title;

  setMeta("name", "description", description);

  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:url", canonicalUrl);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:site_name", "LocalSetu");
  setMeta("property", "og:locale", "en_IN");

  setMeta(
    "name",
    "twitter:card",
    image ? "summary_large_image" : "summary"
  );

  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);

  if (image) {
    const alt = `${name} in ${place}, Jharkhand`;

    setMeta("property", "og:image", image);
    setMeta("property", "og:image:alt", alt);
    setMeta("name", "twitter:image", image);
    setMeta("name", "twitter:image:alt", alt);
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${canonicalUrl}#business`,
    name,
    url: canonicalUrl,
    description,
    address: {
      "@type": "PostalAddress",
      addressLocality: town || district,
      addressRegion: "Jharkhand",
      addressCountry: "IN"
    }
  };

  if (image) {
    schema.image = image;
  }

  const logo = validPublicImage(business.images?.logo);

  if (logo) {
    schema.logo = logo;
  }

  if (business.contact_address) {
    schema.address.streetAddress = cleanText(
      business.contact_address,
      500
    );
  }

  const phone = String(
    business.contact_phone || ""
  ).trim();

  if (/^[6-9][0-9]{9}$/.test(phone)) {
    schema.telephone = `+91${phone}`;
  }

  const rating = Number(business.average_rating);
  const count = Number(business.review_count);

  if (
    Number.isFinite(rating) &&
    rating >= 1 &&
    rating <= 5 &&
    Number.isInteger(count) &&
    count > 0
  ) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(rating.toFixed(2)),
      reviewCount: count,
      bestRating: 5,
      worstRating: 1
    };
  }

  const opening = String(
    business.opening_time || ""
  ).slice(0, 5);

  const closing = String(
    business.closing_time || ""
  ).slice(0, 5);

  const clock = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

  if (
    clock.test(opening) &&
    clock.test(closing) &&
    opening !== closing
  ) {
    schema.openingHoursSpecification = [{
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ],
      opens: opening,
      closes: closing
    }];
  }

  document.getElementById(
    "localsetu-business-schema"
  )?.remove();

  const script = document.createElement("script");

  script.type = "application/ld+json";
  script.id = "localsetu-business-schema";
  script.textContent = JSON.stringify(schema);

  document.head.appendChild(script);

  return () => {
    script.remove();

    restore.reverse().forEach(callback => callback());

    if (document.title === title) {
      document.title = previousTitle;
    }
  };
}
