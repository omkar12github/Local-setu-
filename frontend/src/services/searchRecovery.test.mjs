import test from "node:test";
import assert from "node:assert/strict";
import { buildSearchRecovery } from "./searchRecovery.mjs";

test("city search can expand to district and state", () => {
    const items = buildSearchRecovery({
        search: "best hospital in Daltonganj",
        context: {
            district: "Palamu",
            city: "Daltonganj",
            keywords: ["hospital"],
            ranked: true,
        },
    });

    assert.ok(items.some(
        item => item.query === "best hospital in Palamu"
    ));

    assert.ok(items.some(
        item => item.query === "best hospital in Jharkhand"
    ));
});

test("related healthcare services are suggested", () => {
    const items = buildSearchRecovery({
        search: "hospital in Palamu",
        context: {
            district: "Palamu",
            keywords: ["hospital"],
        },
    });

    assert.ok(items.some(
        item => item.query === "clinic in Palamu"
    ));
});

test("other town suggestions exclude aliases of the same city", () => {
    const items = buildSearchRecovery({
        search: "hospital in Daltonganj",
        context: {
            district: "Palamu",
            city: "Daltonganj",
            keywords: ["hospital"],
        },
        towns: ["Daltonganj", "Medininagar", "Chhatarpur"],
    });

    assert.ok(items.some(item => item.town === "Chhatarpur"));
    assert.ok(!items.some(item => item.town === "Medininagar"));
});

test("no recommendations without a search keyword", () => {
    assert.deepEqual(
        buildSearchRecovery({ search: "" }),
        [],
    );
});
