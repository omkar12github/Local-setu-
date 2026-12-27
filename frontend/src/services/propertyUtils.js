const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }
);

const numberFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    maximumFractionDigits: 2,
  }
);


// ==========================================
// PRICE FORMATTER
// ==========================================

export function formatPropertyPrice(
  price,
  compact = true
) {

  const amount = Number(price);

  if (!Number.isFinite(amount) || amount <= 0) {
    return "Price unavailable";
  }

  if (compact && amount >= 10000000) {

    return (
      "₹" +
      numberFormatter.format(amount / 10000000) +
      " Crore"
    );
  }

  if (compact && amount >= 100000) {

    return (
      "₹" +
      numberFormatter.format(amount / 100000) +
      " Lakh"
    );
  }

  return currencyFormatter.format(amount);
}


// ==========================================
// RENTAL PERIOD
// ==========================================

export function formatRentPeriod(period) {

  const periods = {
    daily: "/ day",
    monthly: "/ month",
    yearly: "/ year",
  };

  return periods[period] || "";
}


// ==========================================
// COMPLETE PROPERTY PRICE
// ==========================================

export function propertyPriceLabel(property) {

  if (!property) return "Price unavailable";

  const price = formatPropertyPrice(
    property.price,
    property.purpose === "sale"
  );

  if (property.purpose === "rent") {
    return `${price} ${formatRentPeriod(
      property.rent_period
    )}`.trim();
  }

  return price;
}


// ==========================================
// PROPERTY AREA
// ==========================================

export function formatPropertyArea(area, unit) {

  const value = Number(area);

  if (!Number.isFinite(value) || value <= 0) {
    return "Area not specified";
  }

  const units = {
    sqft: "sq. ft.",
    sqm: "sq. m.",
    acre: "acre",
    decimal: "decimal",
  };

  return (
    `${numberFormatter.format(value)} ` +
    `${units[unit] || unit || ""}`
  ).trim();
}


// ==========================================
// LOCATION
// ==========================================

export function propertyLocation(property) {

  if (!property) return "Jharkhand";

  const parts = [
    property.locality,
    property.town,
    property.district,
  ].filter(Boolean);

  return [...new Set(parts)].join(", ") ||
    "Jharkhand";
}


// ==========================================
// PROPERTY DATE
// ==========================================

export function formatPropertyDate(value) {

  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }
  ).format(date);
}


// ==========================================
// PROPERTY TYPE
// ==========================================

export function propertyPurposeLabel(value) {

  return {
    rent: "For Rent",
    sale: "For Sale",
  }[value] || "Property";
}


// ==========================================
// FURNISHING
// ==========================================

export function furnishingLabel(value) {

  return {
    furnished: "Fully Furnished",
    semi_furnished: "Semi Furnished",
    unfurnished: "Unfurnished",
    na: "Not Applicable",
  }[value] || "Not Specified";
}


// ==========================================
// PROPERTY STATUS
// ==========================================

export function propertyStatusLabel(status) {

  return {
    draft: "Draft",
    pending: "Pending Approval",
    approved: "Published",
    rejected: "Rejected",
    rented: "Rented",
    sold: "Sold",
    suspended: "Suspended",
    archived: "Archived",
  }[status] || "Unknown";
}