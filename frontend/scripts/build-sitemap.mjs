import { writeFile } from "node:fs/promises";
import { pages } from "../src/components/publicPages.js";

const entries = Object.keys(pages).map(path => {
  if (!/^\/[a-z0-9/-]*$/.test(path)) throw new Error("Invalid sitemap route " + path);
  return "  <url><loc>https://localsetu.in" + path + "</loc></url>";
});

await writeFile(new URL("../dist/sitemap.xml", import.meta.url), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries, "</urlset>", ""
].join("\n"));
