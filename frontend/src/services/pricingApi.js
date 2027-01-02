import { authenticatedRequest as request } from "./api.js";

const BASE = "admin/business-plans/";

export const pricingApi = {

  list(signal) {
    return request(BASE, { signal });
  },

  options(signal) {
    return request(BASE + "options/", { signal });
  },

  create(body) {
    return request(BASE, {
      method: "POST",
      body,
    });
  },

  update(plan, changes) {
    return request(BASE + plan.id + "/", {
      method: "PATCH",
      body: {
        ...changes,
        expected_updated_at: plan.updated_at,
      },
    });
  },

  history(id, signal) {
    return request(BASE + id + "/history/", {
      signal,
    });
  },

  preview(id, percentage, renewal, signal) {
    return request(BASE + id + "/discount-preview/", {
      method: "POST",
      body: {
        percentage,
        renewal,
      },
      signal,
    });
  },
};

export function pricingError(error) {

  const data = error?.data;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) =>
        key.replaceAll("_", " ") + ": " +
        (Array.isArray(value)
          ? value.join(" ")
          : String(value))
      )
      .join(" ");
  }

  return error?.message || "Unable to complete request.";
}

export function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export function cycleLabel(value) {
  return {
    monthly: "Monthly",
    quarterly: "Quarterly",
    half_yearly: "Half yearly",
    yearly: "Yearly",
    lifetime: "Lifetime",
  }[value] || value;
}
