const HISTORY_PREFIX = "localsetu_jobs_v1";

function storageKey(userId, type) {
  return `${HISTORY_PREFIX}_${userId ?? "guest"}_${type}`;
}

function readHistory(userId, type) {
  try {
    const raw = localStorage.getItem(
      storageKey(userId, type)
    );

    const data = JSON.parse(raw || "[]");

    return Array.isArray(data)
      ? data.filter(item =>
          item && typeof item === "object"
        )
      : [];

  } catch {
    return [];
  }
}

function writeHistory(userId, type, records) {
  try {
    localStorage.setItem(
      storageKey(userId, type),
      JSON.stringify(records)
    );

    window.dispatchEvent(
      new Event("localsetu-job-history")
    );

    return true;

  } catch {
    return false;
  }
}

export function getRecentJobs(userId) {
  return readHistory(userId, "viewed").slice(0, 6);
}

export function getRecentSearches(userId) {
  return readHistory(userId, "searches").slice(0, 8);
}

export function rememberJob(userId, job) {
  if (!job?.id || !job?.title) return;

  const previous = getRecentJobs(userId);

  const record = {
    id: job.id,
    title: job.title,
    employer: job.employer_name || "",
    district: job.district || "",
    town: job.town || "",
    category: job.category?.slug || "",
    categoryName: job.category?.name || "",
    viewedAt: Date.now(),
  };

  const updated = [
    record,
    ...previous.filter(
      item => String(item.id) !== String(job.id)
    ),
  ].slice(0, 6);

  writeHistory(userId, "viewed", updated);
}

export function rememberSearch(userId, filters) {
  const search = String(filters?.search || "")
    .trim()
    .slice(0, 120);

  const district =
    filters?.district === "all"
      ? ""
      : String(filters?.district || "");

  const category = String(filters?.category || "");

  if (!search && !district && !category) {
    return;
  }

  const params = new URLSearchParams();

  if (search) params.set("search", search);
  if (district) params.set("district", district);
  if (category) params.set("category", category);

  const query = params.toString();

  const previous = getRecentSearches(userId);

  const record = {
    search,
    district,
    category,
    query,
    searchedAt: Date.now(),
  };

  const updated = [
    record,
    ...previous.filter(
      item => item.query !== query
    ),
  ].slice(0, 8);

  writeHistory(userId, "searches", updated);
}

export function clearJobHistory(userId) {
  try {
    localStorage.removeItem(
      storageKey(userId, "viewed")
    );

    localStorage.removeItem(
      storageKey(userId, "searches")
    );

    window.dispatchEvent(
      new Event("localsetu-job-history")
    );

    return true;

  } catch {
    return false;
  }
}