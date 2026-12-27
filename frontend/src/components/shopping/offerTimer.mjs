export function getOfferStatus(offer, now = Date.now()) {

  const start = Date.parse(offer.starts_at);
  const end = Date.parse(offer.ends_at);

  if (!Number.isFinite(end)) {
    return {
      type: "unknown",
      label: "Check with shop",
      countdown: ""
    };
  }

  if (now >= end) {
    return {
      type: "expired",
      label: "Offer expired",
      countdown: ""
    };
  }

  if (Number.isFinite(start) && now < start) {
    return {
      type: "upcoming",
      label: "Coming soon",
      countdown: ""
    };
  }

  const remaining = end - now;

  const seconds = Math.ceil(remaining / 1000);

  const days = Math.floor(seconds / 86400);

  const hours = Math.floor(
    (seconds % 86400) / 3600
  );

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const secs = seconds % 60;

  const pad = value => String(value).padStart(2, "0");

  const countdown = days > 0
    ? `${days}d ${pad(hours)}h ${pad(minutes)}m`
    : `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;

  return {
    type: remaining <= 86400000 ? "urgent" : "active",
    label: remaining <= 86400000
      ? "Ending Soon"
      : "Active Offer",
    countdown
  };
}

export function formatOfferDate(value) {

  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata"
  }).format(date);
}
