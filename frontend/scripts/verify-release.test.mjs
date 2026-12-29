import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { districts } from "../src/state/districts.js";
import { pages } from "../src/components/publicPages.js";

const dist = new URL("../dist/", import.meta.url);

test("sitemap includes public routes exactly once and excludes private views", async () => {
  const xml = await readFile(new URL("sitemap.xml", dist), "utf8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls.sort(), Object.keys(pages).map(path => "https://localsetu.in" + path).sort());
  assert.equal(new Set(districts).size, 24);
  const required = ["/", "/explore/businesses", "/support", "/privacy", "/terms", "/disclaimer",
    "/property", "/jobs", "/shopping", ...districts.map(d => "/district/" + d.toLowerCase().replaceAll(" ", "-"))];
  for (const path of required) assert.ok(pages[path], path);
  for (const path of Object.keys(pages)) {
    assert.doesNotMatch(path, /[?#]|^\/(admin|login|register|dashboard|business\/dashboard|property\/owner|jobs\/applications)(\/|$)/);
  }
});

test("production HTML references nonempty script and stylesheet files", async () => {
  const html = await readFile(new URL("index.html", dist), "utf8");
  const assets = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map(m => m[1]);
  for (const ext of [".js", ".css"]) assert.ok(assets.some(name => name.endsWith(ext)), ext);
  for (const name of assets) assert.ok((await stat(new URL(name, dist))).size > 0, name);
});
