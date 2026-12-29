import { reportPath } from "./reportPath.mjs";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { authenticatedRequest as api } from "../services/api.js";
import "../styles/support.css";

const base = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");
const tickets = "support/tickets/";
const code = (id) => "LS-" + id.replaceAll("-", "").slice(0, 12).toUpperCase();
const date = (value) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const faq = [
  [
    "How do I list a business?",
    "Choose List Business, sign in with a business account and submit your details for admin review.",
  ],
  [
    "How do I report a suspicious listing?",
    "Choose Fraud or fake listing when raising a ticket. Include the listing link. You can attach a screenshot with personal details hidden. Never share an OTP, password or banking PIN.",
  ],
  [
    "I cannot sign in. How can I get help?",
    "Use the phone, WhatsApp or email links above. Describe the error without sharing your password or verification codes.",
  ],
  [
    "Where can I check a reply?",
    "Sign in and open My tickets. Select your reference number to see the conversation. You can reopen a resolved or closed ticket if you still need help.",
  ],
];

function useContacts(enabled) {
  const [data, setData] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setData(null);
    fetch(base + "/support/contacts/", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (!controller.signal.aborted) setData(d);
      })
      .catch(() => {
        if (!controller.signal.aborted) setData(false);
      });
    return () => controller.abort();
  }, [enabled, attempt]);
  return [data, setData, () => retry((v) => v + 1)];
}

function ContactLinks({ data, retry }) {
  if (data === false)
    return <button onClick={retry}>Retry loading contacts</button>;
  if (!data) return <p role="status">Loading support options…</p>;
  return (
    <div className="su-contacts">
      <a
        href={"https://wa.me/" + data.whatsapp.slice(1)}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a href={"tel:" + data.phone}>Call {data.phone}</a>
      <a href={"mailto:" + data.email}>{data.email}</a>
    </div>
  );
}

export function SupportWidget() {
  const modal = useRef(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [data, , retry] = useContacts(open);
  useEffect(() => {
    modal.current?.close();
    setOpen(false);
  }, [pathname]);
  if (pathname === "/support") return null;
  return (
    <div className="su">
      <button
        className="su-float"
        aria-label="Customer support"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          modal.current.showModal();
        }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M3 14v-3a9 9 0 0 1 18 0v6q0 4-6 4h-3" />
          <rect x="3" y="11" width="5" height="7" rx="2" />
          <rect x="16" y="11" width="5" height="7" rx="2" />
        </svg>
        <span>Support</span>
      </button>
      <dialog
        ref={modal}
        onClose={() => setOpen(false)}
        aria-label="Customer support"
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
      >
        <div className="su-stack">
          <div className="su-line">
            <h2>How can we help?</h2>
            <button aria-label="Close" onClick={() => modal.current.close()}>
              ×
            </button>
          </div>
          <Link className="su-primary" to="/support?view=new">
            Raise a ticket →
          </Link>
          <Link to="/support?view=inbox">Track a ticket</Link>
          <Link to="/support">Help center & FAQs</Link>
          <ContactLinks data={data} retry={retry} />
        </div>
      </dialog>
    </div>
  );
}

function Attachment({ path }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!show) return;
    const c = new AbortController();
    api(path, { responseType: "blob", signal: c.signal })
      .then((blob) => {
        if (!c.signal.aborted) setUrl(URL.createObjectURL(blob));
      })
      .catch(() => {
        if (!c.signal.aborted) setFailed(true);
      });
    return () => c.abort();
  }, [show, path]);
  if (failed) return <p role="alert">Image unavailable</p>;
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <img alt="Attached screenshot" src={url} />
    </a>
  ) : (
    <button disabled={show} onClick={() => setShow(true)}>
      {show ? "Loading…" : "View screenshot"}
    </button>
  );
}

function Compose({ topics, send, busy, listing }) {
  return (
    <form
      className="su-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        if (!body.get("screenshot")?.size) body.delete("screenshot");
        send(body, e.currentTarget);
      }}
    >
      {topics && (
        <>
          <label>
            Topic
            <select name="topic" required defaultValue={listing ? "Fraud or fake listing" : undefined}>
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <input
              name="subject"
              defaultValue={listing ? "Listing report · " + listing : ""}
              required
              maxLength={120}
              placeholder="What do you need help with?"
            />
          </label>
        </>
      )}
      <label>
        {topics ? "Description" : "Reply"}
        <textarea name="text" required maxLength={4000} rows={4} />
      </label>
      <label>
        Optional screenshot · JPG, PNG or WebP, up to 2 MB
        <input
          name="screenshot"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
      </label>
      <small>
        Hide personal details. Never send passwords, OTPs or payment
        information.
      </small>
      <button className="su-primary" disabled={busy}>
        {busy ? "Sending…" : topics ? "Submit ticket" : "Send reply"}
      </button>
    </form>
  );
}

function StaffTools({ ticket, list, update, busy }) {
  return (
    <form
      className="su-line"
      key={ticket.updated}
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        update({ ...data, agent: data.agent || null });
      }}
    >
      <label>
        Status
        <select name="status" defaultValue={ticket.status}>
          {list.statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Priority
        <select name="priority" defaultValue={ticket.priority}>
          {list.priorities.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Assign to
        <select name="agent" defaultValue={ticket.agent || ""}>
          <option value="">Unassigned</option>
          {list.agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name || a.email}
            </option>
          ))}
        </select>
      </label>
      <button disabled={busy}>Update ticket</button>
    </form>
  );
}

export default function Support() {
  const { user, loading } = useAuth();
  return (
    <SupportPage
      key={user?.id || user?.email || "guest"}
      user={user}
      loading={loading}
    />
  );
}

function SupportPage({ user, loading }) {
  const staff = user?.role === "admin";
  const [params, navigate] = useSearchParams();
  const id = params.get("id");
  const view = params.get("view");
  const listing = view === "new" ? reportPath(params.get("listing")) : "";
  const [contacts, setContacts, retry] = useContacts(true);
  const [list, setList] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [revision, refresh] = useState(0);
  const [error, fail] = useState("");
  const [notice, notify] = useState("");
  const [busy, setBusy] = useState(false);
  const path = id && /^[a-f0-9-]{36}$/i.test(id) ? tickets + id + "/" : "";
  const inbox = view === "inbox" || (staff && view === "new");
  useEffect(() => {
    fail("");
    notify("");
    setTicket(null);
  }, [view, id]);
  useEffect(() => {
    if (!user || !inbox) return;
    const c = new AbortController();
    const opts = { signal: c.signal };
    Promise.all([
      api(tickets + "?" + new URLSearchParams({ status, q, offset }), opts),
      path ? api(path, opts) : null,
    ])
      .then(([rows, item]) => {
        if (!c.signal.aborted) {
          setList(rows);
          setTicket(item);
        }
      })
      .catch((err) => {
        if (!c.signal.aborted) fail(err.message);
      });
    return () => c.abort();
  }, [user, inbox, path, q, status, offset, revision]);

  async function save(endpoint, method, body, done) {
    setBusy(true);
    fail("");
    notify("");
    try {
      const result = await api(endpoint, { method, body });
      done(result);
      refresh((v) => v + 1);
    } catch (err) {
      fail(
        Object.values(err.data || {})
          .flat()
          .join(" ") || err.message,
      );
    } finally {
      setBusy(false);
    }
  }
  function update(body) {
    save(path, "PATCH", body, () => notify("Ticket updated."));
  }
  const closed = ["Resolved", "Closed"].includes(ticket?.status);
  const login = (
    <Link className="su-primary" to={listing ? "/login?next=support&listing=" + encodeURIComponent(listing) : "/login?next=support"}>
      {listing ? "Sign in to report this listing →" : "Sign in to manage tickets →"}
    </Link>
  );

  return (
    <main className="container su su-page">
      <header className="su-hero">
        <div>LOCALSETU · {staff ? "ADMINISTRATION" : "CUSTOMER SUPPORT"}</div>
        <h1>{staff ? "Support desk" : "How can we help?"}</h1>
        <p>
          {staff
            ? "Manage requests and update public contact details."
            : "Contact our team or follow a request from your account."}
        </p>
      </header>
      <nav className="su-line" aria-label="Support navigation">
        <Link to="/support">Help center</Link>
        {!staff && <Link to="?view=new">Raise a ticket</Link>}
        <Link to="?view=inbox">{staff ? "All tickets" : "My tickets"}</Link>
        {staff && <Link to="?view=settings">Contact settings</Link>}
      </nav>
      {error && (
        <div role="alert">
          {error}{" "}
          {inbox && (
            <button
              onClick={() => {
                fail("");
                refresh((v) => v + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}
      {notice && <div role="status">{notice}</div>}
      {!view || !["inbox", "new", "settings"].includes(view) ? (
        <div className="su-columns">
          <section className="su-card su-stack">
            <h2>Contact us</h2>
            <ContactLinks data={contacts} retry={retry} />
            <small>
              For private account issues, use a ticket. WhatsApp opens outside
              LocalSetu.
            </small>
          </section>
          <section className="su-card">
            <h2>Frequently asked questions</h2>
            {faq.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </section>
        </div>
      ) : loading ? (
        <p>Checking account…</p>
      ) : !user ? (
        login
      ) : view === "settings" && !staff ? (
        <p>Administrator access required.</p>
      ) : !inbox ? (
        <section className="su-card su-stack">
          {!contacts ? (
            <ContactLinks data={contacts} retry={retry} />
          ) : staff ? (
            <form
              className="su-stack"
              onSubmit={(e) => {
                e.preventDefault();
                save(
                  "support/contacts/",
                  "PUT",
                  Object.fromEntries(new FormData(e.currentTarget)),
                  (data) => {
                    setContacts(data);
                    notify("Public contact details saved.");
                  },
                );
              }}
            >
              <h2>Public contact details</h2>
              {["phone", "whatsapp", "email"].map((k) => (
                <label key={k}>
                  {
                    {
                      phone: "Call number",
                      whatsapp: "WhatsApp number",
                      email: "Email address",
                    }[k]
                  }
                  <input
                    name={k}
                    type={k === "email" ? "email" : "tel"}
                    defaultValue={contacts[k]}
                    required
                  />
                </label>
              ))}
              <small>
                Include the country code, for example +91, with no spaces.
              </small>
              <button disabled={busy} className="su-primary">
                Save contacts
              </button>
            </form>
          ) : (
            <>
              <h2>{listing ? "Report this listing" : "Raise a ticket"}</h2>
              {listing && <p>Reporting <Link to={listing}>{listing}</Link>. Choose the relevant topic and describe what you noticed. Use Other for incorrect details.</p>}
              <Compose
                key={listing}
                listing={listing}
                topics={contacts.topics}
                busy={busy}
                send={(body) =>
                  save(tickets, "POST", body, (r) =>
                    navigate({ view: "inbox", id: r.id }),
                  )
                }
              />
            </>
          )}
        </section>
      ) : (
        <section className="su-card su-stack">
          <div className="su-line">
            {id ? (
              <Link to="?view=inbox">← Back to tickets</Link>
            ) : (
              <h2>{staff ? "Ticket overview" : "My tickets"}</h2>
            )}
            <button
              onClick={() => {
                fail("");
                refresh((v) => v + 1);
              }}
            >
              Refresh
            </button>
          </div>
          {!list ? (
            !error && <p>Loading tickets…</p>
          ) : !id ? (
            <>
              <div className="su-line">
                {list.statuses.map((s) => (
                  <button
                    key={s}
                    aria-pressed={status === s}
                    onClick={() => {
                      setStatus(status === s ? "" : s);
                      setOffset(0);
                    }}
                  >
                    {s} · {list.counts[s] || 0}
                  </button>
                ))}
              </div>
              <form
                className="su-line"
                onSubmit={(e) => {
                  e.preventDefault();
                  setQ(e.currentTarget.term.value.trim());
                  setOffset(0);
                }}
              >
                <input
                  name="term"
                  type="search"
                  defaultValue={q}
                  aria-label="Search tickets"
                  maxLength={120}
                  placeholder="Subject or ticket ID"
                />
                <button>Search</button>
              </form>
              {!list.items.length && <p>No tickets to show.</p>}
              {list.items.map((t) => (
                <Link
                  key={t.id}
                  className="su-row"
                  to={"?view=inbox&id=" + t.id}
                >
                  <small>
                    {code(t.id)} · {date(t.updated)}
                  </small>
                  <strong>{t.subject}</strong>
                  <span>
                    {t.status} · {t.priority} priority
                  </span>
                </Link>
              ))}
              <div className="su-line">
                {offset > 0 && (
                  <button onClick={() => setOffset(offset - 20)}>
                    Previous
                  </button>
                )}
                {list.more && (
                  <button onClick={() => setOffset(offset + 20)}>Next</button>
                )}
              </div>
            </>
          ) : ticket && ticket.id === id ? (
            <>
              <div>
                <small>
                  {code(ticket.id)} · {ticket.topic} · {ticket.status}
                </small>
                <h2>{ticket.subject}</h2>
                {staff && <p>{ticket.customer}</p>}
              </div>
              {staff && (
                <StaffTools
                  ticket={ticket}
                  list={list}
                  update={update}
                  busy={busy}
                />
              )}
              {ticket.messages.map((m) => (
                <article className={m.staff ? "su-staff" : ""} key={m.id}>
                  <strong>
                    {m.staff ? "Support" : staff ? "Customer" : "You"}
                  </strong>{" "}
                  · <small>{date(m.created)}</small>
                  <p>{m.text}</p>
                  {m.screenshot && (
                    <Attachment path={path + "images/" + m.id + "/"} />
                  )}
                </article>
              ))}
              {closed ? (
                !staff && (
                  <button
                    disabled={busy}
                    onClick={() => update({ status: "Open" })}
                  >
                    Reopen ticket
                  </button>
                )
              ) : (
                <Compose
                  busy={busy}
                  send={(body, form) =>
                    save(path, "POST", body, () => {
                      form.reset();
                      notify("Reply sent.");
                    })
                  }
                />
              )}
            </>
          ) : !path ? (
            <p>Invalid ticket ID.</p>
          ) : (
            !error && <p>Opening ticket…</p>
          )}
        </section>
      )}
    </main>
  );
}
