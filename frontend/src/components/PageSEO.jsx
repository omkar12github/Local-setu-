import { clearBreadcrumbSEO, setBreadcrumbSEO } from "./BreadcrumbSEO.js";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const pages = {
  "/district/palamu": ["Explore Palamu – Businesses, Shopping & Jobs", "Discover businesses, shops and employment opportunities in Palamu, Jharkhand."],
  "/district/garhwa": ["Explore Garhwa – Businesses, Shopping & Jobs", "Discover businesses, shops and employment opportunities in Garhwa, Jharkhand."],

  "/": ["Local Businesses, Jobs & Services in Jharkhand", "Discover local businesses, shopping, jobs and services in Palamu and Garhwa."],
  "/explore": ["Explore Palamu & Garhwa", "Explore local businesses, services and opportunities."],
  "/explore/businesses": ["Find Local Businesses", "Discover businesses in Palamu and Garhwa."],
  "/explore/services": ["Find Local Services", "Explore local service listings."],
  "/shopping": ["Local Shopping in Palamu & Garhwa", "Discover local shopping and offers."],
  "/shopping/shops": ["Find Local Shops", "Explore local shops and retailers."],
  "/shopping/products": ["Discover Local Products", "Browse products from local businesses."],
  "/jobs": ["Jobs in Palamu & Garhwa", "Explore local employment opportunities."],
  "/jobs/listings": ["Local Job Opportunities", "Browse available job listings."],
  "/about": ["About Us", "Learn about the Local Setu platform."]
};

function setMeta(attribute, key, content) {
  let tag = document.head.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

export default function PageSEO() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const page = pages[path];

    clearBreadcrumbSEO();

    if (page) {
      setBreadcrumbSEO(path);
    }

    const title = page
      ? `${page[0]} | Local Setu`
      : "Local Setu";

    const description = page
      ? page[1]
      : "Discover local opportunities with Local Setu.";

    document.title = title;

    setMeta("name", "description", description);
    setMeta("name", "robots", page ? "index, follow" : "noindex, follow");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);

    let canonical = document.head.querySelector('link[rel="canonical"]');

    if (page) {
      const url = "https://localsetu.in" + path;

      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }

      canonical.href = url;
      setMeta("property", "og:url", url);
    } else {
      canonical?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
      const detailRoutes = [
        {
          pattern: /^\/business\/(\d+)$/,
          endpoint: "/api/businesses/public/",
          key: "business",
          name: "business_name"
        },
        {
          pattern: /^\/shopping\/shops\/(\d+)$/,
          endpoint: "/api/shops/public/",
          key: "shop",
          name: "business_name"
        },
        {
          pattern: /^\/shopping\/products\/(\d+)$/,
          endpoint: "/api/shops/products/",
          key: "product",
          name: "name"
        },
        {
          pattern: /^\/jobs\/listings\/(\d+)$/,
          endpoint: "/api/jobs/listings/",
          key: "job",
          name: "title"
        },
        {
          pattern: /^\/jobs\/employers\/(\d+)$/,
          endpoint: "/api/jobs/employers/",
          key: "employer",
          name: "business_name"
        }
      ];

      const route = detailRoutes.find(
        item => item.pattern.test(path)
      );

      if (!route) return;

      const id = path.match(route.pattern)[1];
      const controller = new AbortController();

      fetch(`${route.endpoint}${id}/`, {
        signal: controller.signal
      })
        .then(response => {
          if (!response.ok) throw new Error("Listing unavailable");
          return response.json();
        })
        .then(data => {
          if (controller.signal.aborted) return;

          const item = data[route.key];
          const name = item?.[route.name];

          if (
            !data.success ||
            !item ||
            String(item.id) !== id ||
            !name
          ) return;

          const place = [item.town, item.district]
            .filter(Boolean)
            .join(", ");

          const title = `${name}${place ? " in " + place : ""} | Local Setu`;

          const description =
            `Discover ${name}${place ? " in " + place : ""} on Local Setu, Jharkhand.`;

          const url = "https://localsetu.in" + path;

          document.title = title;

          setMeta("name", "description", description);
          setMeta("name", "robots", "index, follow");
          setMeta("property", "og:title", title);
          setMeta("property", "og:description", description);
          setMeta("property", "og:url", url);

          let link = document.head.querySelector(
            'link[rel="canonical"]'
          );

          if (!link) {
            link = document.createElement("link");
            link.rel = "canonical";
            document.head.appendChild(link);
          }

          link.href = url;
          setBreadcrumbSEO(path, name);
        })
        .catch(() => {
          // Unavailable listings remain noindex.
        });

      return () => controller.abort();

    }
  }, [pathname]);

  return null;
}
