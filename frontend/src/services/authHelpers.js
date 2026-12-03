export function dashboardPath(role) {
  switch (role) {
    case "admin":
      return "/admin/dashboard";

    case "business":
      return "/business/dashboard";

    default:
      return "/dashboard";
  }
}

export function getAuthError(error) {
  const data = error?.data;

  if (data && typeof data === "object") {
    const messages = Object.values(data)
      .flat()
      .filter((value) => typeof value === "string");

    if (messages.length) {
      return messages.join(" ");
    }
  }

  if (error instanceof TypeError) {
    return "Unable to connect to the server. Please try again.";
  }

  return error?.message || "Something went wrong.";
}