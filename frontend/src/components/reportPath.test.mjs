import test from "node:test";
import assert from "node:assert/strict";
import { reportPath, ticketDestination } from "./reportPath.mjs";

test("reports preserve the public listing after login", () => {
  for (const path of ["/property/21","/shopping/products/1","/shopping/shops/8","/business/13"]) {
    const target = ticketDestination(new URLSearchParams({listing: path + "/"}));
    assert.equal(target, "/support?view=new&listing=" + encodeURIComponent(path));
  }
});

test("unrelated or external paths cannot become login destinations", () => {
  for (const path of ["https://example.org", "//example.org", "/business/3?token=value", "/admin/dashboard", "/property/owner", "/business/../login"]) {
    assert.equal(reportPath(path), "");
    assert.equal(ticketDestination(new URLSearchParams({listing: path})), "/support?view=inbox");
  }
});
