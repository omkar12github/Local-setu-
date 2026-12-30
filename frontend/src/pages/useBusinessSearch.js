import { useEffect, useRef, useState } from "react";

const API = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

export default function useBusinessSearch({
  district,
  search,
  town,
  category,
  subcategory,
  sort
}) {

  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  const [data, setData] = useState({
    rows: [],
    count: 0,
    loading: true,
    error: ""
  });

  const filterCache = useRef(null);
  const pageSize = 12;

  const [filterOptions, setFilterOptions] = useState({
    district: null,
    towns: [],
    categories: []
  });

  const filterKey = JSON.stringify([
    district,
    search.trim(),
    town,
    category,
    subcategory,
    sort
  ]);

  const [previousKey, setPreviousKey] =
    useState(filterKey);

  const currentPage =
    previousKey === filterKey ? page : 1;

  useEffect(() => {
    setPreviousKey(filterKey);
    setPage(1);
  }, [filterKey]);

  useEffect(() => {

    const controller = new AbortController();

    setData({
      rows: [],
      count: 0,
      loading: true,
      error: ""
    });

    const timer = setTimeout(async () => {

      try {

        const params = new URLSearchParams({
          page: String(currentPage),
          page_size: String(pageSize),

          sort: sort || "newest"
        });

        const cached = filterCache.current;
        if (!cached || cached.district !== district || cached.search !== search.trim() || cached.until <= Date.now()) {
          params.set("include_filters", "1");
        }

        if (district) {
          params.set("district", district);
        }

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (town) {
          params.set("town", town);
        }

        if (category) {
          params.set("category", category);
        }

        if (category && subcategory) {
          params.set("subcategory", subcategory);
        }

        const response = await fetch(
          `${API}/businesses/public/?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 400
              ? "Please check your search terms."
              : "Unable to load businesses."
          );
        }

        const result = await response.json();

        if (
          !Array.isArray(result.results) ||
          !Number.isInteger(result.count)
        ) {
          throw new Error("Invalid search response.");
        }

        if (!controller.signal.aborted && result.filters) {

          filterCache.current = { district, search: search.trim(), until: Date.now() + 60_000 };
          setFilterOptions({
            district,
            towns: Array.isArray(result.filters.towns)
              ? result.filters.towns
              : [],
            categories: Array.isArray(result.filters.categories)
              ? result.filters.categories
              : []
          });

        }

        const rows = result.results.map(item => ({
          ...item,
          name: item.business_name,
          location: [item.locality, item.town].filter(Boolean).join(", "),
          details: item.description
        }));

        if (!controller.signal.aborted) {
          setData({
            rows,
            count: result.count,
            searchContext: result.search_context || {},
            queryKey: filterKey,
            loading: false,
            error: ""
          });
        }

      } catch (error) {

        if (!controller.signal.aborted) {
          setData({
            rows: [],
            count: 0,
            loading: false,
            error: error.message
          });
        }

      }

    }, search.trim() ? 350 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [
    district,
    search,
    town,
    category,
    subcategory,
    sort,
    currentPage,
    attempt
  ]);

  return {
    ...data,
    suggestionRows:
      data.queryKey === filterKey && !data.loading && !data.error
        ? data.rows
        : [],
    filterOptions: filterOptions.district === district
      ? filterOptions
      : { towns: [], categories: [] },
    page: currentPage,
    pageSize,
    totalPages: Math.ceil(data.count / pageSize),
    setPage,
    retry: () => {
      filterCache.current = null;
      setAttempt(value => value + 1);
    }
  };
}
