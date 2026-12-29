const services = [
    ["Hospital", "hospital", "hosptal", "aspatal", "\u0905\u0938\u094d\u092a\u0924\u093e\u0932"],
    ["Doctor", "doctor", "docter", "daktar", "\u0921\u0949\u0915\u094d\u091f\u0930"],
    ["Medical store", "pharmacy", "chemist", "\u092e\u0947\u0921\u093f\u0915\u0932 \u0938\u094d\u091f\u094b\u0930"],
    ["Restaurant", "restaurant", "resturant"],
    ["School", "school", "\u0938\u094d\u0915\u0942\u0932"],
    ["College", "college"],
    ["Grocery store", "grocery", "kirana"],
    ["Electrician", "electrician"],
    ["Plumber", "plumber"],
    ["Local services", "services"],
    ["Clinic", "clinic"],
    ["Dentist", "dentist"],
];

function normalize(value) {
    return String(value || "")
        .normalize("NFC")
        .trim()
        .toLowerCase();
}

export function buildSearchSuggestions({
    query = "",
    district = "",
    districts = [],
    history = [],
    results = [],
} = {}) {
    const text = normalize(query);
    const suggestions = [];
    const seen = new Set();

    function add(item) {
        if (seen.has(item.key)) return;

        seen.add(item.key);
        suggestions.push(item);
    }

    for (const value of history.slice(0, 8)) {
        if (typeof value !== "string") continue;
        if (text && !normalize(value).includes(text)) continue;

        add({
            key: "query:" + normalize(value),
            label: value,
            query: value,
            description: "Recent search",
            type: "history",
        });

        if (suggestions.length >= 2) break;
    }

    if (text.length >= 2) {
        for (const item of results.slice(0, 4)) {
            if (!item.id || !item.name) continue;

            add({
                key: "business:" + item.id,
                label: item.name,
                description: [
                    item.category,
                    item.location || item.town,
                    item.district,
                ].filter(Boolean).join(" \u00b7 "),
                id: item.id,
                type: "business",
            });
        }
    }

    const primaryPlaces = district
        ? [district]
        : [""];

    if (district === "Palamu") {
        primaryPlaces.push("Daltonganj");
    }

    const places = text.includes(" in ")
        ? [...new Set([
            ...primaryPlaces,
            "Daltonganj",
            "Medininagar",
            ...districts,
        ])]
        : primaryPlaces;

    const ranked = /^(best|top)\s+/.test(text);
    const keyword = text.replace(/^(best|top)\s+/, "");

    for (const [name, ...aliases] of services) {
        for (const place of places) {
            const value = [
                ranked ? "Best " + name.toLowerCase() : name,
                place ? "in " + place : "",
            ].filter(Boolean).join(" ");

            const matches =
                !keyword ||
                normalize(value).includes(keyword) ||
                aliases.some(alias => normalize(alias).includes(keyword));

            if (!matches) continue;

            add({
                key: "query:" + normalize(value),
                label: value,
                query: value,
                description: "Suggested search",
                type: "query",
            });

            if (suggestions.length >= 8) {
                return suggestions.slice(0, 8);
            }
        }
    }

    return suggestions.slice(0, 8);
}
