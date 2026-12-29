import {districts as areas} from "../state/districts.js";
const DOMAIN = "https://localsetu.in";
const SCHEMA_ID = "localsetu-breadcrumb-schema";

const navigation = {
  "/explore": [
    ["Explore", "/explore"]
  ],
  "/explore/businesses": [
    ["Explore", "/explore"],
    ["Businesses", "/explore/businesses"]
  ],
  "/explore/services": [
    ["Explore", "/explore"],
    ["Services", "/explore/services"]
  ],
  "/shopping": [
    ["Shopping", "/shopping"]
  ],
  "/shopping/shops": [
    ["Shopping", "/shopping"],
    ["Shops", "/shopping/shops"]
  ],
  "/shopping/products": [
    ["Shopping", "/shopping"],
    ["Products", "/shopping/products"]
  ],
  "/jobs": [
    ["Jobs", "/jobs"]
  ],
  "/jobs/listings": [
    ["Jobs", "/jobs"],
    ["Job Listings", "/jobs/listings"]
  ],
  ...Object.fromEntries(areas.map(d=>{
    const url="/district/"+d.toLowerCase().replaceAll(" ","-");
    return [url, [[d,url]]];
  })),
  "/property": [["Property", "/property"]],
  "/property/listings": [["Property", "/property"], ["Listings", "/property/listings"]],
  "/privacy": [["Privacy Policy", "/privacy"]],
  "/terms": [["Terms of Use", "/terms"]],
  "/disclaimer": [["Disclaimer", "/disclaimer"]],
  "/support": [["Contact & Help Centre", "/support"]],
  "/about": [
    ["About Us", "/about"]
  ]
};

export function clearBreadcrumbSEO() {
  document.getElementById(SCHEMA_ID)?.remove();
}

export function setBreadcrumbSEO(path, listingName = "") {
  clearBreadcrumbSEO();

  let trail = navigation[path];

  if (listingName) {
    if (/^\/business\/\d+$/.test(path)) {
      trail = [
        ...navigation["/explore/businesses"],
        [listingName, path]
      ];
    } else if (/^\/shopping\/shops\/\d+$/.test(path)) {
      trail = [
        ...navigation["/shopping/shops"],
        [listingName, path]
      ];
    } else if (/^\/shopping\/products\/\d+$/.test(path)) {
      trail = [
        ...navigation["/shopping/products"],
        [listingName, path]
      ];
    } else if (/^\/jobs\/listings\/\d+$/.test(path)) {
      trail = [
        ...navigation["/jobs/listings"],
        [listingName, path]
      ];
    } else if (/^\/jobs\/employers\/\d+$/.test(path)) {
      trail = [
        ...navigation["/jobs"],
        [listingName, path]
      ];
    }
  }

  if (!trail) return;

  const items = [["Home", "/"], ...trail];

  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, url], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: DOMAIN + url
    }))
  };

  const script = document.createElement("script");

  script.id = SCHEMA_ID;
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(schema);

  document.head.appendChild(script);
}
