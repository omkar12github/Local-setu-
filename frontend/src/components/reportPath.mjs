// Only public listing paths are accepted. Never forward an arbitrary URL.
export function reportPath(value) {
  return typeof value === "string" && /^\/(business|property|shopping\/shops|shopping\/products)\/[1-9]\d{0,18}\/?$/.test(value)
    ? value.replace(/\/$/, "") : "";
}

export function ticketDestination(params) {
  const path = reportPath(params.get("listing"));
  return path ? "/support?view=new&listing=" + encodeURIComponent(path) : "/support?view=inbox";
}
