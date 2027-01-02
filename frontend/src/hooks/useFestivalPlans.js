import { useEffect, useState } from "react";

import {
  getBusinessPlans,
} from "../services/publicPricing.js";


export default function useFestivalPlans(
  district = "",
  category = "",
  revision = 0
) {

  const key = JSON.stringify([
    district,
    category,
    revision,
  ]);

  const [state, setState] = useState({
    key: "",
    plans: [],
    loading: true,
    error: "",
  });

  const [now, setNow] = useState(Date.now());


  useEffect(() => {

    let disposed = false;

    let request = null;

    let timeout = null;


    async function load() {

      if (disposed) return;

      request?.abort();

      const controller = new AbortController();

      request = controller;

      clearTimeout(timeout);

      timeout = setTimeout(
        () => controller.abort(),
        12000
      );

      try {

        const plans = await getBusinessPlans(
          district,
          category,
          controller.signal
        );

        if (
          disposed ||
          controller !== request ||
          controller.signal.aborted
        ) return;

        setNow(Date.now());

        setState({
          key,
          plans,
          loading: false,
          error: "",
        });

      } catch (error) {

        if (
          disposed ||
          controller !== request
        ) return;

        setState({
          key,
          plans: [],
          loading: false,
          error: "Unable to load business plans.",
        });

      } finally {

        if (request === controller) {
          clearTimeout(timeout);
        }

      }

    }

    load();

    const refresh = setInterval(() => {

      if (!document.hidden) {
        load();
      }

    }, 60000);

    function visibility() {

      if (!document.hidden) {

        setNow(Date.now());

        load();

      }

    }

    document.addEventListener(
      "visibilitychange",
      visibility
    );

    return () => {

      disposed = true;

      request?.abort();

      clearTimeout(timeout);

      clearInterval(refresh);

      document.removeEventListener(
        "visibilitychange",
        visibility
      );

    };

  }, [district, category, revision, key]);


  useEffect(() => {

    if (state.key !== key) return;

    const expiryTimes = state.plans
      .map(plan => plan.offer?.localExpiry)
      .filter(value =>
        Number.isFinite(value) && value > now
      );

    if (!expiryTimes.length) return;

    const nextExpiry = Math.min(...expiryTimes);

    const timer = setTimeout(() => {

      setNow(Date.now());

    }, Math.min(
      2147483000,
      Math.max(1, nextExpiry - Date.now() + 10)
    ));

    return () => clearTimeout(timer);

  }, [state, now, key]);


  if (state.key !== key) {

    return {
      plans: [],
      loading: true,
      error: "",
    };

  }

  return {
    ...state,

    plans: state.plans.map(plan => {

      if (
        plan.offer &&
        plan.offer.localExpiry <= now
      ) {

        return {
          ...plan,
          offer: null,
        };

      }

      return plan;

    }),
  };

}
