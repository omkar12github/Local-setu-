import {
  useCallback,
  useEffect,
  useState,
} from "react";


export default function usePropertyData(load) {

  const [attempt, setAttempt] = useState(0);

  const [state, setState] = useState({
    data: null,
    loading: true,
    error: "",
    status: null,
  });

  useEffect(() => {

    const controller = new AbortController();

    let active = true;

    setState({
      data: null,
      loading: true,
      error: "",
      status: null,
    });

    async function fetchData() {

      try {

        const data = await load(
          controller.signal
        );

        if (!active) return;

        setState({
          data,
          loading: false,
          error: "",
          status: null,
        });

      } catch (error) {

        if (
          !active ||
          error.name === "AbortError"
        ) {
          return;
        }

        setState({
          data: null,
          loading: false,
          error:
            error.message ||
            "Unable to load property information.",
          status: error.status || null,
        });
      }
    }

    fetchData();

    return () => {
      active = false;
      controller.abort();
    };

  }, [load, attempt]);

  const retry = useCallback(() => {
    setAttempt(previous => previous + 1);
  }, []);

  return {
    ...state,
    retry,
  };
}