import { preparePlans } from "./offerClock.mjs";
import { publicRequest } from "./publicApi.js";

export async function getBusinessPlans(
  district = "",
  category = "",
  signal
) {

  const query = new URLSearchParams();

  if (district) query.set("district", district);

  if (category) query.set("category", category);

  const result = await publicRequest(
    "business-plans/?" + query.toString(),
    signal
  );

  if (
    result?.success !== true ||
    !Array.isArray(result.plans)
  ) {
    throw new Error("Invalid pricing response.");
  }

  return preparePlans(
    result.plans,
    result.server_time
  );
}

export async function getPricingCategories(signal) {

  const result = await publicRequest(
    "businesses/public/categories/",
    signal
  );

  if (!Array.isArray(result?.categories)) {
    throw new Error("Unable to load categories.");
  }

  return result.categories;
}

export function planRegistrationUrl(
  plan,
  district,
  category
) {

  const query = new URLSearchParams();

  if (plan) {

    query.set("plan", plan.code);

    query.set("version", plan.plan_version);

    if (
      plan.offer?.offer_version &&
      plan.offer.localExpiry > Date.now()
    ) {

      query.set("offerVersion", plan.offer.offer_version);

    }
  }

  if (district) {
    query.set("planDistrict", district);
  }

  if (category) {
    query.set("planCategory", category);
  }

  return "/add-business" +
    (query.toString() ? "?" + query.toString() : "");
}
