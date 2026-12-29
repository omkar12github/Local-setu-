import test from "node:test";
import assert from "node:assert/strict";
import { buildSearchSuggestions } from "./searchSuggestions.mjs";

test("district-specific suggested searches", () => {
    const suggestions = buildSearchSuggestions({
        query: "hos",
        district: "Palamu",
    });

    assert.ok(
        suggestions.some(item => item.query === "Hospital in Palamu")
    );
});

test("Hindi search aliases", () => {
    const suggestions = buildSearchSuggestions({
        query: "\u0905\u0938\u094d\u092a\u0924\u093e\u0932",
        district: "Palamu",
    });

    assert.ok(suggestions.some(item => item.label.startsWith("Hospital")));
});

test("actual business results retain their identity", () => {
    const suggestions = buildSearchSuggestions({
        query: "hospital",
        results: [{
            id: 17,
            name: "Demo Hospital",
            town: "Daltonganj",
            district: "Palamu",
        }],
    });

    assert.ok(
        suggestions.some(item => item.type === "business" && item.id === 17)
    );
});

test("recent searches are deduplicated", () => {
    const suggestions = buildSearchSuggestions({
        query: "hospital",
        history: ["Hospital", "Hospital"],
    });

    assert.equal(
        new Set(suggestions.map(item => item.key)).size,
        suggestions.length
    );
});

test("explicit city suggestions", () => {
    const suggestions = buildSearchSuggestions({
        query: "hospital in dalt",
    });

    assert.ok(
        suggestions.some(item => item.query === "Hospital in Daltonganj")
    );
});
