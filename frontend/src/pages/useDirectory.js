import { useEffect, useState } from "react";
import { loadDistrict } from "./directory.mjs";

const base = import.meta.env.VITE_API_URL || "http://127.0.0.1:8001/api";

export default function useDirectory(district) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadDistrict(base, district, signal).then(rows => {
      if (!signal.aborted) setState({ district, attempt, rows });
    }).catch(() => {
      if (!signal.aborted) setState({ district, attempt, error: true });
    });
    return () => controller.abort();
  }, [district, attempt]);
  const current = state?.district === district && state.attempt === attempt;
  return {
    rows: current ? state.rows || [] : [],
    loading: !current,
    error: current && state.error,
    retry: () => setAttempt(value => value + 1)
  };
}
