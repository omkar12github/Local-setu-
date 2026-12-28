export const columns = {
  district: "District", users: "Users", businesses: "Businesses",
  pending: "Pending", approved: "Approved", rejected: "Rejected"
};

export function summarize(districts, users, businesses) {
  const blank = district => ({district, users:0, businesses:0, pending:0, approved:0, rejected:0});
  const regions = new Map(districts.map(name => [name, blank(name)]));
  const other = blank("Unassigned");
  for (const user of users) (regions.get(user.district) || other).users++;
  for (const item of businesses) {
    const row = regions.get(item.district) || other;
    row.businesses++;
    if (["approved", "rejected", "pending"].includes(item.status)) row[item.status]++;
  }
  const rows = [...regions.values()];
  if (other.users || other.businesses) rows.push(other);
  return rows;
}

export function selectRows(rows, query, sort) {
  return rows.filter(row => row.district.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => (sort === "district" ? 0 : b[sort] - a[sort]) || a.district.localeCompare(b.district));
}

// Only canonical district names and numeric totals enter the export.
export function reportCSV(rows) {
  return [Object.values(columns), ...rows.map(row => Object.keys(columns).map(key => row[key]))]
    .map(fields => fields.join(",")).join("\r\n");
}
