import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link, useLocation } from "react-router-dom";
import { publicRequest } from "../services/publicApi.js";
import { artworks } from "../services/festivalThemes.mjs";
import { districts } from "../state/districts.js";
import "../styles/festivalCenter.css";

const memory = new Map();

function readValue(key) {
  try {
    return localStorage.getItem(key) || memory.get(key);
  } catch {
    return memory.get(key);
  }
}

function remember(key, value) {
  memory.set(key, value);

  try {
    localStorage.setItem(key, value);
  } catch {
    // Browser storage may be unavailable.
  }
}

function indianDay(time) {
  return new Date(
    time + 330 * 60000
  ).toISOString().slice(0, 10);
}

function getArt(item) {
  return artworks[item?.theme] || artworks.classic;
}

function themeStyle(item) {
  const art = getArt(item);

  return {
    "--festival-start": art[1],
    "--festival-end": art[2],
  };
}

function noticeKey(item) {
  return "localsetu-notice-" +
    item.id + "-" + item.starts_at;
}

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="23"
      height="23"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}

function Decorations({ campaign }) {
  if (!campaign) return null;

  const icon = getArt(campaign)[0];

  return (
    <div
      className={"fest-decor fest-effect-" + campaign.theme}
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, index) => (
        <span
          key={index}
          style={{
            left: `${3 + index * 8.3}%`,
            animationDelay: `${-(index * 0.65)}s`,
            animationDuration: `${5 + index % 4}s`,
            fontSize: `${13 + (index % 4) * 4}px`,
          }}
        >
          {index % 3 === 0 ? icon : "\u2726"}
        </span>
      ))}
    </div>
  );
}

function RegistrationLink({ campaign, onClick }) {
  if (!campaign.show_registration_button) return null;

  return (
    <Link
      className="fest-register"
      to="/add-business"
      onClick={onClick}
    >
      List Your Business &rarr;
    </Link>
  );
}

function FestivalDialog({ children, onClose, title }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;

    dialog.showModal();

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = original;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="fest-dialog"
      aria-label={title}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="fest-dialog-body">
        <button
          type="button"
          className="fest-close"
          aria-label="Close"
          onClick={onClose}
        >
          &times;
        </button>

        {children}
      </div>
    </dialog>
  );
}

function FestivalContent({ district, homepage }) {
  const [campaigns, setCampaigns] = useState([]);
  const [modal, setModal] = useState("");
  const [popupId, setPopupId] = useState(null);
  const [time, setTime] = useState(Date.now());
  const [revision, setRevision] = useState(0);
  const [dismissed, setDismissed] = useState([]);

  const offset = useRef(0);

  useEffect(() => {
    let disposed = false;
    let request = null;

    async function loadCampaigns() {
      if (document.hidden) return;

      request?.abort();

      const controller = new AbortController();
      request = controller;

      const query = new URLSearchParams();

      if (district) {
        query.set("district", district);
      }

      try {
        const response = await publicRequest(
          "campaigns/active/?" + query.toString(),
          controller.signal
        );

        if (
          disposed ||
          controller.signal.aborted ||
          !Array.isArray(response.campaigns)
        ) return;

        const serverTime = Date.parse(response.server_time);

        if (Number.isFinite(serverTime)) {
          offset.current = serverTime - Date.now();
        }

        setTime(Date.now() + offset.current);
        setCampaigns(response.campaigns);

      } catch (error) {
        if (disposed || controller.signal.aborted) return;

        // Keep the main website usable if campaigns are unavailable.
        setCampaigns([]);
      }
    }

    loadCampaigns();

    const refresh = setInterval(loadCampaigns, 60000);

    const clock = setInterval(() => {
      if (!document.hidden) {
        setTime(Date.now() + offset.current);
      }
    }, 1000);

    function visibility() {
      if (!document.hidden) {
        setTime(Date.now() + offset.current);
        loadCampaigns();
      }
    }

    function syncStorage() {
      setRevision(value => value + 1);
    }

    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("storage", syncStorage);

    return () => {
      disposed = true;
      request?.abort();
      clearInterval(refresh);
      clearInterval(clock);
      document.removeEventListener(
        "visibilitychange", visibility
      );
      window.removeEventListener("storage", syncStorage);
    };
  }, [district]);

  const active = campaigns.filter(item =>
    Date.parse(item.starts_at) <= time &&
    Date.parse(item.ends_at) > time &&
    (!item.district || item.district === district)
  );

  const banner = homepage
    ? active.find(item =>
        item.show_banner && !dismissed.includes(item.id)
      )
    : null;

  const theme = homepage
    ? active.find(item => item.show_theme)
    : null;

  const popup = homepage
    ? active.find(item => item.show_popup)
    : null;

  const notices = active.filter(
    item => item.show_notification
  );

  const unread = notices.filter(
    item => readValue(noticeKey(item)) !== "read"
  ).length;

  const day = indianDay(time);

  const openedPopup = active.find(
    item => item.id === popupId && item.show_popup
  );

  useEffect(() => {
    if (!popup || modal || !homepage) return;

    const key = "localsetu-festival-popup-day";

    if (readValue(key) === day) return;

    const timer = setTimeout(() => {
      if (
        document.hidden ||
        document.querySelector("dialog[open]") ||
        readValue(key) === day
      ) return;

      const focused = document.activeElement;

      if (
        focused &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(focused.tagName)
      ) return;

      remember(key, day);
      setPopupId(popup.id);
      setModal("greeting");
    }, 1300);

    return () => clearTimeout(timer);
  }, [popup, modal, homepage, day]);

  useEffect(() => {
    if (modal === "greeting" && !openedPopup) {
      setModal("");
    }

    if (modal === "notifications" && !notices.length) {
      setModal("");
    }
  }, [modal, openedPopup, notices.length]);

  function closeModal() {
    setModal("");
    setPopupId(null);
  }

  function openNotices() {
    notices.forEach(item => {
      remember(noticeKey(item), "read");
    });

    setRevision(value => value + 1);
    setModal("notifications");
  }

  if (
    !banner &&
    !popup &&
    !theme &&
    !notices.length &&
    !modal
  ) return null;

  return (
    <div
      className="fest-center"
      data-revision={revision}
    >
      {(banner || notices.length > 0 || theme) && (
        <section
          className={
            "fest-strip" +
            (banner ? " fest-has-banner" : "") +
            (theme ? " fest-has-theme" : "")
          }
          style={themeStyle(banner || theme)}
          aria-label="LocalSetu announcements"
        >
          <Decorations campaign={theme} />

          <div className="fest-inner">

            {banner && (
              <>
                <div className="fest-banner-icon" aria-hidden="true">
                  {getArt(banner)[0]}
                </div>

                <div className="fest-banner-content">
                  <span className="fest-eyebrow">
                    LOCALSETU &middot; {banner.district || "JHARKHAND"}
                  </span>

                  <h2>{banner.heading}</h2>

                  <p>{banner.message}</p>
                </div>

                <RegistrationLink campaign={banner} />
              </>
            )}

            {!banner && theme && (
              <div className="fest-theme-label">
                <span aria-hidden="true">{getArt(theme)[0]}</span>
                <strong>{theme.heading}</strong>
              </div>
            )}

            {!banner && !theme && notices.length > 0 && (
              <span className="fest-update-label">
                LocalSetu updates
              </span>
            )}

            {notices.length > 0 && (
              <button
                type="button"
                className="fest-bell"
                onClick={openNotices}
                aria-label={`${unread} unread announcements`}
                aria-haspopup="dialog"
              >
                <BellIcon />

                {unread > 0 && (
                  <span>{unread > 99 ? "99+" : unread}</span>
                )}
              </button>
            )}

            {banner && (
              <button
                type="button"
                className="fest-dismiss"
                onClick={() =>
                  setDismissed(ids => [...ids, banner.id])
                }
                aria-label="Dismiss announcement"
              >
                &times;
              </button>
            )}

          </div>
        </section>
      )}

      {modal === "greeting" && openedPopup && (
        <FestivalDialog
          title="Festival greeting"
          onClose={closeModal}
        >
          <div
            className="fest-greeting"
            style={themeStyle(openedPopup)}
          >
            {openedPopup.show_theme && (
              <Decorations campaign={openedPopup} />
            )}

            <div className="fest-greeting-content">

              <div className="fest-large-art" aria-hidden="true">
                {getArt(openedPopup)[0]}
              </div>

              <small>LOCALSETU</small>

              <h2>{openedPopup.heading}</h2>

              <p>{openedPopup.message}</p>

              <div className="fest-location">
                {openedPopup.district || "Jharkhand"}
              </div>

              <RegistrationLink
                campaign={openedPopup}
                onClick={closeModal}
              />

              <button
                className="fest-continue"
                type="button"
                onClick={closeModal}
              >
                Continue exploring &rarr;
              </button>

            </div>
          </div>
        </FestivalDialog>
      )}

      {modal === "notifications" && (
        <FestivalDialog
          title="LocalSetu notifications"
          onClose={closeModal}
        >
          <div className="fest-inbox">

            <small>LOCALSETU</small>

            <h2>Notifications</h2>

            <p>Festival greetings and local announcements</p>

            <div className="fest-inbox-list">
              {notices.map(item => (
                <article key={item.id}>
                  <div className="fest-notice-icon" aria-hidden="true">
                    {getArt(item)[0]}
                  </div>

                  <div>
                    <h3>{item.heading}</h3>

                    <p>{item.message}</p>

                    <small>
                      {item.district || "All Jharkhand"}
                    </small>

                    <RegistrationLink
                      campaign={item}
                      onClick={closeModal}
                    />
                  </div>
                </article>
              ))}
            </div>

          </div>
        </FestivalDialog>
      )}

    </div>
  );
}

export default function FestivalCenter({ district }) {
  const { pathname } = useLocation();

  const districtPage = districts.find(
    name =>
      pathname === "/district/" +
        name.toLowerCase().replaceAll(" ", "-")
  );

  const selectedDistrict = districtPage || district || "";

  const homepage = pathname === "/" || Boolean(districtPage);

  const excluded = [
    "/admin",
    "/dashboard",
    "/login",
    "/register",
    "/support",
    "/add-business",
    "/business/dashboard",
    "/business/images",
    "/property/owner",
    "/jobs/applications",
  ];

  if (
    excluded.some(
      path => pathname === path || pathname.startsWith(path + "/")
    )
  ) return null;

  return (
    <FestivalContent
      key={selectedDistrict + "-" + String(homepage)}
      district={selectedDistrict}
      homepage={homepage}
    />
  );
}
