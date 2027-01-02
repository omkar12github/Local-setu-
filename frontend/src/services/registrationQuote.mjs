function amount(value) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const text = String(value).trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const [whole, fraction = ""] = text.split(".");

  const paise =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  return Number.isSafeInteger(paise) ? paise : null;
}

export function registrationQuote(plan, now = Date.now()) {
  if (!plan || !plan.code || !plan.plan_version) {
    return null;
  }

  const original = amount(plan.registration_price);

  if (original === null) {
    return null;
  }

  const offer = plan.offer;

  const standard = {
    code: plan.code,
    name: plan.name,
    planVersion: plan.plan_version,
    offerVersion: "",
    originalPrice: original / 100,
    finalPrice: original / 100,
    savings: 0,
    percentage: 0,
    festival: "",
    headline: "",
    discounted: false,
    expiresAt: null,
    showCountdown: false,
  };

  if (!offer) {
    return standard;
  }

  const expiry = Number(offer.localExpiry);

  if (!Number.isFinite(expiry)) {
    return null;
  }

  if (expiry <= now) {
    return standard;
  }

  const finalPrice = amount(offer.final_price);
  const offerOriginal = amount(offer.original_price);
  const savings = amount(offer.savings);
  const percentage = Number(offer.percentage);

  if (
    !offer.offer_version ||
    !Number.isInteger(percentage) ||
    percentage < 1 ||
    percentage > 100 ||
    finalPrice === null ||
    savings === null ||
    offerOriginal !== original ||
    finalPrice >= original ||
    finalPrice + savings !== original
  ) {
    return null;
  }

  return {
    ...standard,
    offerVersion: offer.offer_version,
    finalPrice: finalPrice / 100,
    savings: savings / 100,
    percentage,
    festival: offer.festival || "Festival Offer",
    headline: offer.headline || "Special registration offer",
    discounted: true,
    expiresAt: expiry,
    showCountdown: Boolean(offer.show_countdown),
  };
}

export function selectionFromQuote(quote) {
  if (!quote) {
    return null;
  }

  return {
    code: quote.code,
    planVersion: quote.planVersion,
    offerVersion: quote.offerVersion || "",
  };
}

export function verifySelection(
  plans,
  selection,
  now = Date.now()
) {
  if (!selection) {
    return {
      status: "none",
      valid: true,
      quote: null,
      message: "",
    };
  }

  const plan = plans.find(
    item => item.code === selection.code
  );

  if (!plan) {
    return {
      status: "unavailable",
      valid: false,
      quote: null,
      message:
        "This plan is unavailable for your district or category.",
    };
  }

  const quote = registrationQuote(plan, now);

  if (!quote) {
    return {
      status: "invalid",
      valid: false,
      quote: null,
      message:
        "Pricing could not be verified. Refresh the plans.",
    };
  }

  if (selection.planVersion !== quote.planVersion) {
    return {
      status: "price_changed",
      valid: false,
      quote,
      message:
        "Plan pricing has changed. Please select the plan again.",
    };
  }

  if (
    (selection.offerVersion || "") !== quote.offerVersion
  ) {
    return {
      status: "offer_changed",
      valid: false,
      quote,
      message:
        "The festival offer has changed or expired. Confirm the new price.",
    };
  }

  return {
    status: "verified",
    valid: true,
    quote,
    message: "",
  };
}

export function registrationPayload(verification) {
  if (!verification || !verification.valid) {
    throw new Error(
      "Confirm current pricing before registration."
    );
  }

  if (!verification.quote) {
    return {};
  }

  const quote = verification.quote;

  return {
    plan_code: quote.code,
    plan_version: quote.planVersion,
    ...(quote.offerVersion
      ? { offer_version: quote.offerVersion }
      : {}),
  };
}

export function formatRegistrationPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function registrationCountdown(
  expiresAt,
  now = Date.now()
) {
  if (
    !Number.isFinite(expiresAt) ||
    expiresAt <= now
  ) {
    return null;
  }

  const total = Math.ceil(
    (expiresAt - now) / 1000
  );

  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  const pad = value =>
    String(value).padStart(2, "0");

  return (
    `${pad(days)}d ${pad(hours)}h ` +
    `${pad(minutes)}m ${pad(seconds)}s`
  );
}
