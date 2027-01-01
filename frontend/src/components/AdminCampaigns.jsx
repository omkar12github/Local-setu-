import { artworks } from "../services/festivalThemes.mjs";
import React, { useEffect, useState } from "react";
import { authenticatedRequest as api } from "../services/api.js";
import "../styles/adminCampaigns.css";

const API = "admin/campaigns/";

const switches = [
  ["show_banner", "Homepage banner", "Display a promotional banner"],
  ["show_popup", "Welcome popup", "Show a festival greeting"],
  ["show_theme", "Festival animation", "Enable decorative effects"],
  ["show_notification", "In-app notification", "Display in the notification feed"],
  ["show_registration_button", "Business registration", "Show the List Your Business button"],
];



function istInput(value) {
  return new Date(
    new Date(value).getTime() + 330 * 60000
  ).toISOString().slice(0, 16);
}

function formatDate(value) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatus(item, now) {
  if (!item.is_published) return "draft";
  if (now < Date.parse(item.starts_at)) return "scheduled";
  if (now >= Date.parse(item.ends_at)) return "expired";
  return "live";
}

function newCampaign() {
  return {
    name: "",
    heading: "",
    message: "",
    theme: "classic",
    district: "",
    starts_at: istInput(Date.now()),
    ends_at: istInput(Date.now() + 86400000),
    priority: 10,
    is_published: false,
    show_banner: true,
    show_popup: false,
    show_theme: false,
    show_notification: false,
    show_registration_button: false,
  };
}

function errorText(error) {
  const data = error?.data;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) =>
        key + ": " + (
          Array.isArray(value)
            ? value.join(" ")
            : String(value)
        )
      )
      .join(" ");
  }

  return error?.message || "Unable to complete the request.";
}

function CampaignPreview({ draft }) {
  const art = artworks[draft.theme] || artworks.classic;

  return (
    <div
      className="fc-preview"
      style={{
        background:
          `linear-gradient(135deg,${art[1]},${art[2]})`
      }}
    >
      <span className="fc-art" aria-hidden="true">
        {art[0]}
      </span>

      <small>LOCALSETU</small>

      <h2>
        {draft.heading || "Your festival greeting"}
      </h2>

      <p>
        {draft.message || "Your campaign message will appear here."}
      </p>

      <strong>
        {draft.district || "All Jharkhand"}
      </strong>

      {draft.show_registration_button && (
        <div className="fc-preview-button">
          List Your Business &rarr;
        </div>
      )}
    </div>
  );
}

export default function AdminCampaigns() {
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(
      () => setNow(Date.now()), 30000
    );

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    Promise.all([
      api(API, { signal: controller.signal }),
      api("admin/campaign-options/", {
        signal: controller.signal
      }),
    ])
      .then(([records, config]) => {
        if (controller.signal.aborted) return;

        if (
          !Array.isArray(records) ||
          !Array.isArray(config.themes) ||
          !Array.isArray(config.districts)
        ) {
          throw new Error("Invalid campaign response.");
        }

        setItems(records);
        setOptions(config);
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(errorText(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [revision]);

  function update(field, value) {
    setDraft(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  function openEditor(item) {
    setError("");
    setMessage("");

    if (!item) {
      setDraft(newCampaign());
      return;
    }

    setDraft({
      ...item,
      starts_at: istInput(item.starts_at),
      ends_at: istInput(item.ends_at),
    });
  }

  async function execute(endpoint, method, body, success) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api(endpoint, { method, body });

      setDraft(null);
      setMessage(success);
      setNow(Date.now());
      setRevision(value => value + 1);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function save(event) {
    event.preventDefault();

    const body = {
      name: draft.name.trim(),
      heading: draft.heading.trim(),
      message: draft.message.trim(),
      theme: draft.theme,
      district: draft.district,
      priority: Number(draft.priority),
      starts_at: draft.starts_at + ":00+05:30",
      ends_at: draft.ends_at + ":00+05:30",
      is_published: draft.is_published,
    };

    for (const [key] of switches) {
      body[key] = Boolean(draft[key]);
    }

    if (!body.name || !body.heading || !body.message) {
      setError("Enter campaign name, heading and message.");
      return;
    }

    if (Date.parse(body.ends_at) <= Date.parse(body.starts_at)) {
      setError("End time must be after start time.");
      return;
    }

    if (
      body.is_published &&
      !switches.slice(0, 4).some(([key]) => body[key])
    ) {
      setError("Enable at least one display option.");
      return;
    }

    if (
      body.is_published &&
      !window.confirm(
        "Save this as a published campaign? It will follow the selected schedule."
      )
    ) return;

    await execute(
      draft.id ? API + draft.id + "/" : API,
      draft.id ? "PATCH" : "POST",
      body,
      "Campaign saved successfully."
    );
  }

  function changePublication(item) {
    const publish = !item.is_published;

    if (!window.confirm(
      (publish ? "Publish " : "Unpublish ") + item.name + "?"
    )) return;

    execute(
      API + item.id + "/",
      "PATCH",
      { is_published: publish },
      publish ? "Campaign published." : "Campaign unpublished."
    );
  }

  function remove(item) {
    if (!window.confirm(
      "Permanently delete " + item.name + "?"
    )) return;

    execute(
      API + item.id + "/",
      "DELETE",
      undefined,
      "Campaign deleted."
    );
  }

  const statuses = [
    "all", "live", "scheduled", "draft", "expired"
  ];

  const visible = items.filter(item => {
    const text = [
      item.name,
      item.heading,
      item.district,
      item.theme,
    ].join(" ").toLowerCase();

    return (
      (filter === "all" || getStatus(item, now) === filter) &&
      text.includes(search.trim().toLowerCase())
    );
  });

  return (
    <section className="fc-admin">

      {error && (
        <div className="fc-error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="fc-success" role="status">
          {message}
        </div>
      )}

      {!draft && (
        <>
          <div className="fc-header">
            <div>
              <small>LOCALSETU CAMPAIGNS</small>
              <h2>Celebrate with your community</h2>
              <p>
                Manage greetings, announcements and seasonal promotions.
              </p>
            </div>

            <button
              className="fc-primary"
              disabled={loading || busy || !options}
              onClick={() => openEditor(null)}
            >
              + Create Campaign
            </button>
          </div>

          <div className="fc-stats">
            {statuses.map(status => (
              <button
                key={status}
                aria-pressed={filter === status}
                onClick={() => setFilter(status)}
              >
                <span>{status === "all" ? "Total" : status}</span>
                <strong>
                  {status === "all"
                    ? items.length
                    : items.filter(
                        item => getStatus(item, now) === status
                      ).length}
                </strong>
              </button>
            ))}
          </div>

          <div className="fc-toolbar">
            <input
              type="search"
              placeholder="Search campaigns or districts"
              aria-label="Search campaigns"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />

            <button
              disabled={loading || busy}
              onClick={() => setRevision(value => value + 1)}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="fc-empty">Loading campaigns...</div>
          ) : !visible.length ? (
            <div className="fc-empty">
              <h3>No matching campaigns</h3>
              <p>Create a festival greeting or change your filters.</p>
            </div>
          ) : (
            <div className="fc-list">
              {visible.map(item => (
                <article key={item.id} className="fc-card">
                  <div className="fc-card-title">
                    <span className="fc-icon">
                      {(artworks[item.theme] || artworks.classic)[0]}
                    </span>

                    <div>
                      <h3>{item.name}</h3>
                      <p>{item.district || "All Jharkhand"}</p>
                    </div>

                    <span className={
                      "fc-status fc-" + getStatus(item, now)
                    }>
                      {getStatus(item, now)}
                    </span>
                  </div>

                  <h4>{item.heading}</h4>

                  <p>{item.message}</p>

                  <div className="fc-tags">
                    {switches.map(([key, label]) =>
                      item[key] ? (
                        <span key={key}>{label}</span>
                      ) : null
                    )}
                  </div>

                  <div className="fc-dates">
                    <div>Start: {formatDate(item.starts_at)}</div>
                    <div>End: {formatDate(item.ends_at)}</div>
                    <div>Priority: {item.priority}</div>
                  </div>

                  <div className="fc-buttons">
                    <button
                      disabled={busy}
                      onClick={() => openEditor(item)}
                    >
                      Edit
                    </button>

                    <button
                      disabled={busy || (
                        !item.is_published &&
                        Date.parse(item.ends_at) <= now
                      )}
                      onClick={() => changePublication(item)}
                    >
                      {item.is_published ? "Unpublish" : "Publish"}
                    </button>

                    <button
                      className="fc-danger"
                      disabled={busy}
                      onClick={() => remove(item)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {draft && (
        <form onSubmit={save} className="fc-editor">

          <div className="fc-form">
            <h2>
              {draft.id ? "Edit campaign" : "Create campaign"}
            </h2>

            <label>
              Campaign name
              <input
                required
                maxLength={120}
                value={draft.name}
                placeholder="Diwali Celebration 2027"
                onChange={e => update("name", e.target.value)}
              />
            </label>

            <label>
              Greeting heading
              <input
                required
                maxLength={160}
                value={draft.heading}
                placeholder="Happy Diwali!"
                onChange={e => update("heading", e.target.value)}
              />
            </label>

            <label>
              Festival message
              <textarea
                required
                rows={5}
                maxLength={600}
                value={draft.message}
                placeholder="Write your greeting in Hindi or English..."
                onChange={e => update("message", e.target.value)}
              />
              <small>{draft.message.length}/600</small>
            </label>

            <div className="fc-pair">
              <label>
                Festival theme
                <select
                  value={draft.theme}
                  onChange={e => update("theme", e.target.value)}
                >
                  {options.themes.map(theme => (
                    <option key={theme.code} value={theme.code}>
                      {theme.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Target district
                <select
                  value={draft.district}
                  onChange={e => update("district", e.target.value)}
                >
                  <option value="">All Jharkhand</option>

                  {options.districts.map(name => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <h3>Campaign schedule</h3>
            <p>All dates and times use Indian Standard Time.</p>

            <div className="fc-pair">
              <label>
                Start date and time
                <input
                  required
                  type="datetime-local"
                  value={draft.starts_at}
                  onChange={e => update("starts_at", e.target.value)}
                />
              </label>

              <label>
                Expiry date and time
                <input
                  required
                  type="datetime-local"
                  value={draft.ends_at}
                  onChange={e => update("ends_at", e.target.value)}
                />
              </label>
            </div>

            <label>
              Display priority (0-100)
              <input
                type="number"
                required
                min="0"
                max="100"
                value={draft.priority}
                onChange={e => update("priority", e.target.value)}
              />
            </label>

            <h3>Display controls</h3>

            {switches.map(([key, title, description]) => (
              <label className="fc-switch" key={key}>
                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>

                <input
                  type="checkbox"
                  role="switch"
                  checked={draft[key]}
                  onChange={e => update(key, e.target.checked)}
                />
              </label>
            ))}

            <label className="fc-switch fc-publish">
              <span>
                <strong>Publish campaign</strong>
                <small>Turn off to keep this campaign as a draft.</small>
              </span>

              <input
                type="checkbox"
                role="switch"
                checked={draft.is_published}
                onChange={e => update("is_published", e.target.checked)}
              />
            </label>

            <div className="fc-buttons">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setDraft(null);
                  setError("");
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="fc-primary"
                disabled={busy}
              >
                {busy
                  ? "Saving..."
                  : draft.is_published
                    ? "Save published campaign"
                    : "Save draft"}
              </button>
            </div>
          </div>

          <aside className="fc-preview-panel">
            <h3>Live content preview</h3>

            <CampaignPreview draft={draft} />

            <p>
              Preview updates as you type. Public visibility
              follows the campaign schedule and display settings.
            </p>
          </aside>

        </form>
      )}

    </section>
  );
}
