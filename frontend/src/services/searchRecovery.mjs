const relatedServices = {
    hospital: ["doctor", "clinic", "pharmacy"],
    doctor: ["hospital", "clinic", "pharmacy"],
    pharmacy: ["medical store", "hospital", "clinic"],
    restaurant: ["food", "grocery"],
    school: ["college", "education"],
    electrician: ["plumber", "local services"],
    plumber: ["electrician", "local services"],
};

const cityAliases = new Set([
    "daltonganj",
    "daltanganj",
    "dalton ganj",
    "medininagar",
    "medini nagar",
]);

function normalize(value) {
    const text = String(value || "").trim().toLowerCase();
    return cityAliases.has(text) ? "daltonganj" : text;
}

export function buildSearchRecovery({
    search = "",
    context = {},
    district = "",
    town = "",
    towns = [],
    filtered = false,
} = {}) {
    const area = context.statewide
        ? ""
        : context.district || district;

    const keywords = Array.isArray(context.keywords)
        ? context.keywords.join(" ")
        : "";

    if (!search.trim() || !keywords) return [];

    const phrase = (context.ranked ? "best " : "") + keywords;
    const suggestions = [];

    function add(label, query, targetTown = "") {
        if (query.length > 150 || query.split(/\s+/).length > 10) {
            return;
        }

        if (suggestions.some(
            item => item.query === query && item.town === targetTown
        )) return;

        suggestions.push({ label, query, town: targetTown });
    }

    if (area && (context.city || context.place || town || filtered)) {
        add(
            `Search throughout ${area}`,
            `${phrase} in ${area}`,
        );
    }

    if (area || context.city || context.place || town || filtered) {
        add(
            "Search across Jharkhand",
            `${phrase} in Jharkhand`,
        );
    }

    const firstWord = keywords.split(" ")[0];

    for (const service of relatedServices[firstWord] || []) {
        const location = area || "Jharkhand";

        add(
            `${service.charAt(0).toUpperCase() + service.slice(1)} in ${location}`,
            `${service} in ${location}`,
        );
    }

    if (area) {
        const excluded = new Set(
            [context.city, context.place, town]
                .filter(Boolean)
                .map(normalize)
        );

        for (const candidate of towns) {
            if (!candidate || excluded.has(normalize(candidate))) {
                continue;
            }

            excluded.add(normalize(candidate));

            add(
                `Search in ${candidate}`,
                `${phrase} in ${area}`,
                candidate,
            );

            if (suggestions.length >= 8) break;
        }
    }

    return suggestions.slice(0, 8);
}
