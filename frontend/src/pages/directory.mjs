export async function loadDistrict(base, district, signal) {
  const url = base.replace(/\/+$/, "") + "/businesses/public/?" +
    new URLSearchParams({ district });
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Directory unavailable");
  const rows = await response.json();
  if (!Array.isArray(rows)) throw Error("Invalid directory");
  return rows.filter(row => !district || row.district === district).map(row => ({
    ...row, name: row.business_name, location: row.town, details: row.description
  }));
}

export function matches(rows, search, category) {
  const terms = search.trim().toLowerCase().split(/\s+/);
  return rows.filter(row => {
    if (category && row.category !== category) return false;
    const text = [row.name, row.district, row.location, row.category, row.details]
      .join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
