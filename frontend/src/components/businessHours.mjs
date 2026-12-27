const istFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

function parseTime(value) {
  if (!value || typeof value !== "string") return null;

  const match = value.match(
    /^([01][0-9]|2[0-3]):([0-5][0-9])(?::[0-5][0-9](?:[.][0-9]+)?)?$/
  );

  if (!match) return null;

  return Number(match[1]) * 60 + Number(match[2]);
}

function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = String(minutes % 60).padStart(2, "0");

  return `${hours % 12 || 12}:${mins} ${hours >= 12 ? "PM" : "AM"}`;
}

export function getISTMinutes(date = new Date()) {
  const parts = istFormatter.formatToParts(date);

  const hours = Number(
    parts.find(part => part.type === "hour").value
  );

  const minutes = Number(
    parts.find(part => part.type === "minute").value
  );

  return hours * 60 + minutes;
}

export function getBusinessStatus(
  opening,
  closing,
  now = new Date()
) {
  const start = parseTime(opening);
  const end = parseTime(closing);

  if (start === null || end === null || start === end) {
    return {
      type: "unknown",
      label: "Hours unavailable",
      detail: "Contact business for timings"
    };
  }

  const current = getISTMinutes(now);

  const isOpen = start < end
    ? current >= start && current < end
    : current >= start || current < end;

  const untilClosing = (end - current + 1440) % 1440;
  const untilOpening = (start - current + 1440) % 1440;

  if (isOpen && untilClosing <= 30) {
    return {
      type: "closing",
      label: "Closing Soon",
      detail: `Closes at ${formatTime(end)}`
    };
  }

  if (isOpen) {
    return {
      type: "open",
      label: "Open Now",
      detail: `Closes at ${formatTime(end)}`
    };
  }

  if (untilOpening <= 30) {
    return {
      type: "opening",
      label: "Opening Soon",
      detail: `Opens at ${formatTime(start)}`
    };
  }

  return {
    type: "closed",
    label: "Closed",
    detail: `Opens at ${formatTime(start)}`
  };
}
