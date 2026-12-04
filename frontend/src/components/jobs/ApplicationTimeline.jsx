import JobStatus from "./JobStatus";


function formatTimelineDate(value) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }
  ).format(date);
}


export default function ApplicationTimeline({
  history = [],
}) {
  const orderedHistory = [...history].sort(
    (a, b) =>
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime()
  );


  if (!orderedHistory.length) {
    return (
      <p className="ls-ej-muted">
        No status history is available.
      </p>
    );
  }


  return (
    <div className="ls-js-timeline">

      {orderedHistory.map((item) => (

        <article
          className="ls-js-timeline-event"
          key={item.id}
        >

          <span
            className="ls-js-timeline-dot"
            aria-hidden="true"
          />

          <div className="ls-js-timeline-content">

            <div className="ls-ej-panel-heading">

              <JobStatus
                status={item.new_status}
                label={item.new_status_label}
              />

              <small className="ls-ej-muted">
                {formatTimelineDate(item.created_at)}
              </small>

            </div>

            {item.previous_status && (

              <p className="ls-ej-muted">
                Previous status:{" "}
                {item.previous_status_label ||
                  item.previous_status.replaceAll("_", " ")}
              </p>

            )}

            {item.note && (
              <p className="ls-ej-copy">
                {item.note}
              </p>
            )}

          </div>

        </article>

      ))}

    </div>
  );
}