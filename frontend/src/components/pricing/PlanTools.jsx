import React, { useEffect, useState } from "react";

import {
  pricingApi,
  money,
  pricingError,
} from "../../services/pricingApi.js";

export default function PlanTools({
  plan,
  mode,
  onClose,
}) {

  const [records, setRecords] = useState([]);
  const [percentage, setPercentage] = useState("50");
  const [renewal, setRenewal] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {

    if (mode !== "history") return;

    const controller = new AbortController();

    setBusy(true);

    pricingApi.history(plan.id, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setRecords(data);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(pricingError(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setBusy(false);
        }
      });

    return () => controller.abort();

  }, [plan.id, mode]);

  async function calculate(event) {

    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setResult(null);

    try {

      const data = await pricingApi.preview(
        plan.id,
        Number(percentage),
        renewal
      );

      setResult(data);

    } catch (err) {

      setError(pricingError(err));

    } finally {

      setBusy(false);
    }
  }

  return (
    <section className="bp-panel">

      <div className="bp-panel-heading">

        <h3>
          {mode === "history"
            ? "Plan change history"
            : "Festival discount preview"}
        </h3>

        <button type="button" onClick={onClose}>
          Back to plans
        </button>

      </div>

      <h4>{plan.name}</h4>

      {error && (
        <div className="bp-error" role="alert">
          {error}
        </div>
      )}

      {mode === "history" ? (

        <div className="bp-history">

          {busy && <p>Loading history...</p>}

          {!busy && !records.length && (
            <p>No recorded changes.</p>
          )}

          {records.map(record => (

            <article key={record.id}>

              <strong>{record.action.toUpperCase()}</strong>

              <p>
                {record.changed_by_name || "Administrator"}
              </p>

              <small>
                {new Date(record.created_at).toLocaleString(
                  "en-IN",
                  { timeZone: "Asia/Kolkata" }
                )}
                {" IST"}
              </small>

              <details>

                <summary>View changes</summary>

                {Object.entries(record.current_data)
                  .filter(([key, value]) =>
                    JSON.stringify(value) !==
                    JSON.stringify(record.previous_data[key])
                  )
                  .map(([key, value]) => (
                    <p key={key}>
                      <b>{key.replaceAll("_", " ")}</b>
                      {" "}
                      {String(record.previous_data[key] ?? "-")}
                      {" -> "}
                      {String(value ?? "-")}
                    </p>
                  ))}

              </details>

            </article>

          ))}

        </div>

      ) : (

        <form onSubmit={calculate}>

          <fieldset disabled={busy}>

            <div className="bp-fields">

              <label className="bp-field">

                <span>Discount percentage</span>

                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  required
                  value={percentage}
                  onChange={event => {
                    setPercentage(event.target.value);
                    setResult(null);
                  }}
                />

              </label>

              <label className="bp-field">

                <span>Applicable to</span>

                <select
                  value={renewal ? "renewal" : "registration"}
                  onChange={event => {
                    setRenewal(
                      event.target.value === "renewal"
                    );
                    setResult(null);
                  }}
                >

                  <option value="registration">
                    New registration
                  </option>

                  {plan.billing_cycle !== "lifetime" && (
                    <option value="renewal">
                      Renewal
                    </option>
                  )}

                </select>

              </label>

            </div>

            <div className="bp-actions">

              <button
                type="submit"
                className="bp-primary"
              >
                {busy ? "Calculating..." : "Calculate offer"}
              </button>

            </div>

          </fieldset>

          {result && (

            <div className="bp-offer-result">

              <small>FESTIVAL OFFER PREVIEW</small>

              <h2>{result.percentage}% OFF</h2>

              <del>{money(result.original_price)}</del>

              <strong>
                {money(result.final_price)}
              </strong>

              <p>
                Customer saves {money(result.discount_amount)}
              </p>

              <p>
                Preview only. No offer has been published.
              </p>

            </div>

          )}

        </form>

      )}

    </section>
  );
}
