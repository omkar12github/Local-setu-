import React, { useRef, useState } from "react";
import { districts } from "../state/districts.js";

function Icon({ pin = false }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {pin ? <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.7" />
      </> : <>
        <circle cx="10" cy="10" r="7" />
        <path d="m15 15 6 6" />
      </>}
    </svg>
  );
}

export default function HeroSearch({ district, changeDistrict, search, setSearch, suggestions, onSearch }) {
  const picker = useRef(null);
  const filter = useRef(null);
  const keyword = useRef(null);
  const [query, setQuery] = useState("");
  const selected = district || "";
  const options = ["", ...districts].filter(name =>
    (name || "All districts").toLowerCase().includes(query.trim().toLowerCase())
  );

  function choose(name) {
    picker.current.close();
    if (name !== selected) changeDistrict(name);
  }

  return (
    <>
      <form className="jh-find" role="search" onSubmit={event => {
        event.preventDefault();
        onSearch();
      }}>
        <button className="jh-location" type="button" aria-haspopup="dialog"
          onClick={() => {
            setQuery("");
            picker.current.showModal();
            filter.current.focus();
            picker.current.querySelector("ul").scrollTop = 0;
          }}>
          <Icon pin />
          <span><small>District</small>{selected || "All districts"}</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none"/>
          </svg>
        </button>
        <div className="jh-keyword">
          <Icon />
          <label>
            <small>What are you looking for?</small>
            <input ref={keyword} type="search" list="business-suggestions" maxLength={150}
              aria-label={"Search businesses in " + (district || "Jharkhand")}
              placeholder="Businesses, towns or services" value={search}
              onChange={e => setSearch(e.target.value)} />
          </label>
          {search && <button className="jh-cross" type="button" aria-label="Clear search"
            onClick={() => { setSearch(""); keyword.current.focus(); }}>×</button>}
        </div>
        <datalist id="business-suggestions">
          {suggestions.map(name => <option key={name} value={name} />)}
        </datalist>
        <button className="jh-go" type="submit">Search <span aria-hidden="true">→</span></button>
      </form>

      <dialog className="jh-picker" ref={picker} aria-labelledby="jh-picker-title"
        onClick={e => { if (e.target === picker.current) picker.current.close(); }}>
        <div>
          <div className="jh-picker-head">
            <h2 id="jh-picker-title">Choose your district</h2>
            <button type="button" className="jh-cross" aria-label="Close district picker"
              onClick={() => picker.current.close()}>×</button>
          </div>
          <label>
            <Icon />
            <input ref={filter} type="search" aria-label="Find a district"
              placeholder="Type a district name" value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") { e.preventDefault(); picker.current.close(); }
                if (e.key === "Enter" && !e.nativeEvent.isComposing && options.length === 1) { e.preventDefault(); choose(options[0]); }
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  picker.current.querySelector("li button")?.focus();
                }
              }} />
          </label>
          <ul>
            {options.map(name => (
              <li key={name}>
                <button type="button" aria-pressed={selected === name} onClick={() => choose(name)}>
                  <Icon pin />{name || "All districts"}
                  {selected === name && <span aria-hidden="true">✓</span>}
                </button>
              </li>
            ))}
          </ul>
          {!options.length && <div role="status">No district found. Try another spelling.</div>}
        </div>
      </dialog>
    </>
  );
}
