export function preparePlans(
  plans,
  serverTime,
  receivedAt = Date.now()
) {

  const server = Date.parse(serverTime);

  return plans.map(plan => {

    const offer = plan.offer;

    if (!offer || !Number.isFinite(server)) {
      return { ...plan, offer: null };
    }

    const start = Date.parse(offer.starts_at);

    const end = Date.parse(offer.ends_at);

    const original = Number(offer.original_price);

    const finalPrice = Number(offer.final_price);

    const percentage = Number(offer.percentage);

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      !Number.isFinite(original) ||
      !Number.isFinite(finalPrice) ||
      !Number.isInteger(percentage) ||
      percentage < 1 ||
      percentage > 100 ||
      original <= 0 ||
      finalPrice < 0 ||
      finalPrice >= original ||
      original !== Number(plan.registration_price) ||
      !offer.offer_version ||
      start > server ||
      end <= server
    ) {

      return { ...plan, offer: null };

    }

    return {
      ...plan,
      offer: {
        ...offer,
        localExpiry: receivedAt + (end - server),
      },
    };

  });
}


export function currentOffer(plan, now = Date.now()) {

  const offer = plan?.offer;

  if (!offer) return null;

  if (
    !Number.isFinite(offer.localExpiry) ||
    offer.localExpiry <= now
  ) {
    return null;
  }

  return offer;
}


export function bestOffer(plans, now = Date.now()) {

  const eligible = plans.filter(plan => {

    const offer = currentOffer(plan, now);

    return (
      offer &&
      offer.show_registration_banner === true
    );

  });

  return eligible.sort((a, b) =>

    Number(b.offer.percentage) -
    Number(a.offer.percentage) ||

    Number(b.offer.savings) -
    Number(a.offer.savings)

  )[0] || null;

}


export function countdownParts(expiry, now = Date.now()) {

  const remaining = Math.max(
    0,
    Math.ceil((expiry - now) / 1000)
  );

  return {
    days: Math.floor(remaining / 86400),
    hours: Math.floor((remaining % 86400) / 3600),
    minutes: Math.floor((remaining % 3600) / 60),
    seconds: remaining % 60,
    expired: remaining === 0,
  };
}
