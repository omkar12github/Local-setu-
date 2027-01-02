import React, { useEffect, useState } from "react";

import {
  countdownParts,
} from "../../services/offerClock.mjs";


export default function OfferCountdown({ expiry }) {

  const [time, setTime] = useState(
    () => countdownParts(expiry)
  );

  useEffect(() => {

    function update() {

      setTime(countdownParts(expiry));

    }

    update();

    const timer = setInterval(update, 1000);

    document.addEventListener(
      "visibilitychange",
      update
    );

    return () => {

      clearInterval(timer);

      document.removeEventListener(
        "visibilitychange",
        update
      );

    };

  }, [expiry]);


  if (time.expired) return null;


  return (

    <div className="mo-countdown">

      <span className="mo-countdown-title">
        Offer ends in
      </span>

      <div
        className="mo-clock"
        role="timer"
        aria-live="off"
      >

        {[
          ["Days", time.days],
          ["Hours", time.hours],
          ["Min", time.minutes],
          ["Sec", time.seconds],
        ].map(([label, value]) => (

          <div key={label} className="mo-time">

            <strong>
              {String(value).padStart(2, "0")}
            </strong>

            <small>{label}</small>

          </div>

        ))}

      </div>

    </div>

  );
}
