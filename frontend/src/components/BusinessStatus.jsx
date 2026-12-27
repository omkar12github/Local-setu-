import { useEffect, useState } from "react";
import { getBusinessStatus } from "./businessHours.mjs";
import "../styles/businessStatus.css";

export default function BusinessStatus({
  opening,
  closing
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer;

    function refresh() {
      setNow(new Date());

      clearTimeout(timer);

      timer = setTimeout(
        refresh,
        60000 - (Date.now() % 60000) + 50
      );
    }

    function handleVisibility() {
      if (!document.hidden) refresh();
    }

    refresh();

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      clearTimeout(timer);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, []);

  const status = getBusinessStatus(
    opening,
    closing,
    now
  );

  return (
    <div
      className={`ls-hours-status ls-hours-${status.type}`}
      title="Based on listed daily business hours in IST"
    >
      <span className="ls-hours-badge">
        <span className="ls-hours-dot" aria-hidden="true" />
        {status.label}
      </span>

      <span className="ls-hours-detail">
        {status.detail}
      </span>
    </div>
  );
}
