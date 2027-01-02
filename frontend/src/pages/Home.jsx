import FestivalMegaOffer from "../components/pricing/FestivalMegaOffer.jsx";
import SearchEmpty from "../components/SearchEmpty.jsx";
import { buildSearchRecovery } from "../services/searchRecovery.mjs";
import BusinessSkeleton from "../components/BusinessSkeleton.jsx";
import SearchHistory from "../components/SearchHistory.jsx";
import AdvancedSearch from "../components/AdvancedSearch.jsx";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { districts } from "../state/districts.js";
import useBusinessSearch from "./useBusinessSearch.js";
import SearchPagination from "../components/SearchPagination.jsx";

import ListingResults from "../components/ListingResults.jsx";
import "../state/home.css";
import HeroSearch from "../components/HeroSearch.jsx";
import { districtHindi } from "../state/districtHindi.js";
import districtApi, {
  districtImageUrl
} from "../services/districtApi.js";

const top = ["shopping", "jobs", "property", "food", "services", "healthcare"];
const featured = ["Ranchi", "East Singhbhum", "Deoghar", "Palamu"];
const names = { shopping: "Shops", services: "Services" };
const places = [...featured, ...districts.filter(d => !featured.includes(d))];

export default function Home({
  district,
  changeDistrict,
  categories,
  isDistrictPage = false,
  children
}) {
  const [search, setSearch] = useState("");

  const [districtProfiles, setDistrictProfiles] = useState({});
  const [loadedPhoto, setLoadedPhoto] = useState("");

  React.useEffect(() => {
    const controller = new AbortController();

    districtApi.getAll(controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;

        const records = Array.isArray(data)
          ? data
          : data.results || [];

        setDistrictProfiles(
          Object.fromEntries(
            records.map(item => [item.district, item])
          )
        );
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          console.warn("District profiles unavailable", error);
        }
      });

    return () => controller.abort();
  }, []);

  const districtProfile = districtProfiles[district];

  const districtPhoto = districtProfile?.image_url
    ? districtImageUrl(districtProfile.image_url)
    : "";

  React.useEffect(() => {
    setLoadedPhoto("");

    if (!districtPhoto) return;

    const image = new Image();
    let active = true;

    image.onload = () => {
      if (active) setLoadedPhoto(districtPhoto);
    };

    image.onerror = () => {
      if (active) setLoadedPhoto("");
    };

    image.src = districtPhoto;

    return () => {
      active = false;
    };
  }, [districtPhoto]);

  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("localsetu-search-history") || "[]"
      );

      return Array.isArray(saved)
        ? saved.filter(item =>
            typeof item === "string" &&
            item.length <= 150
          ).slice(0, 8)
        : [];
    } catch {
      return [];
    }
  });

  function updateHistory(items) {
    setHistory(items);

    try {
      localStorage.setItem(
        "localsetu-search-history",
        JSON.stringify(items)
      );
    } catch {
      // Continue if browser storage is unavailable.
    }
  }

  function saveSearch(value) {
    const keyword = value.trim();

    if (keyword.length < 2 || keyword.length > 150) return;

    const updated = [
      keyword,
      ...history.filter(item =>
        item.toLowerCase() !== keyword.toLowerCase()
      )
    ].slice(0, 8);

    updateHistory(updated);
  }

  function selectSearch(value) {
    setSearch(value);
    saveSearch(value);

    document.getElementById("listings")?.scrollIntoView({
      behavior: "smooth"
    });
  }
  const [more, setMore] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const label = district || "Jharkhand";

  const [town, setTown] = useState("");
  const [category, setCategoryCode] = useState("");
  const [subcategory, setSubcategory] = useState("");

  function setCategory(value) {
    setCategoryCode(value);
    setSubcategory("");
  }
  const [sort, setSort] = useState("newest");

  React.useEffect(() => {
    setTown("");
    setCategory("");
  }, [district]);

  const {
    rows,
    count,
    loading,
    error,
    retry,
    page,
    pageSize,
    totalPages,
    setPage,
    filterOptions,
    searchContext,
    suggestionRows
  } = useBusinessSearch({
    district,
    search,
    town,
    category,
    subcategory,
    sort
  });

  const searchPlace = [
    searchContext?.place,
    searchContext?.city,
    searchContext?.district
  ].filter(Boolean).join(", ") || (searchContext?.statewide ? "Jharkhand" : label);

  const filteredResults = rows;

  const recovery = buildSearchRecovery({
    search,
    context: searchContext,
    district,
    town,
    towns: filterOptions?.towns || [],
    filtered: Boolean(category || town),
  });

  function resetSearch() {
    setSearch("");
    setTown("");
    setCategory("");
    setSort("newest");
    setPage(1);
  }

  function recoverSearch(item) {
    setTown(item.town || "");
    setCategory("");
    setSort("newest");
    setPage(1);
    selectSearch(item.query);
  }

  const quickSearches = [
    "Hospital",
    "Medical store",
    "Restaurant",
    "School",
    "Electrician",
  ];

  const ordered = [
    ...top.map(slug => categories.find(item => item.slug === slug)).filter(Boolean),
    ...categories.filter(item => !top.includes(item.slug))
  ];
  const suffix = district ? "?district=" + encodeURIComponent(district) : "";
  const routes = { shopping: "/shopping/shops" + suffix, jobs: "/jobs/listings" + suffix };

  return (
    <main className="jh-home">
      <section
        className="jh-land"
        style={loadedPhoto && loadedPhoto === districtPhoto ? {
          backgroundImage:
            `linear-gradient(90deg,rgba(0,30,12,.94),rgba(0,30,12,.25)),url(${JSON.stringify(loadedPhoto)})`,
          backgroundSize: "cover",
          backgroundPosition: "center"
        } : undefined}
      >
        <div className="jh-johar" lang="hi" aria-live="polite" aria-atomic="true">
          जोहार{" "}
          <span>{districtHindi[district] || "झारखंड"}</span>
        </div>
        <h1>Discover<br/><span>{label}.</span></h1>
        <p>
          {districtProfile?.description ||
            `Find local shops, jobs, homes and services in ${label}.`}
        </p>
        <HeroSearch district={district} changeDistrict={changeDistrict}
          search={search} setSearch={setSearch}
          history={history}
          results={suggestionRows}
          loading={loading}
          onSelect={selectSearch}
          onSearch={() => {
            saveSearch(search);
            document.getElementById("listings")?.scrollIntoView();
          }}
        />
        <div className="ls-quick-searches" aria-label="Suggested searches">
          <span>Try:</span>
          {quickSearches.map(keyword => (
            <button
              key={keyword}
              type="button"
              onClick={() => recoverSearch({
                query: district ? keyword + " in " + district : keyword,
                town: "",
              })}
            >
              {keyword}
            </button>
          ))}
        </div>
      </section>
      <div className="jh-body">
        <FestivalMegaOffer
          district={district || ""}
          placement="home"
        />

        <section id="categories">
          <div className="jh-bar">
            <h2>Browse categories</h2>
            <button aria-expanded={more} aria-controls="jh-cats" onClick={() => setMore(!more)}>
              {more ? "Show less ↑" : "View all →"}
            </button>
          </div>
          <div id="jh-cats" className="jh-choices">
            {ordered.slice(0, more ? ordered.length : 6).map(({slug, name, icon}) => {
              const i = top.indexOf(slug);
              return <Link key={slug} to={routes[slug] || "/explore/" + slug}>
                {i < 0 ? <span aria-hidden="true">{icon}</span> :
                  <i aria-hidden="true" style={{backgroundPosition:
                    (([161,409,650,894,1137,1379][i]-75)/1386*100)+"% 69%"}}/>}
                {names[slug] || name}
              </Link>;
            })}
          </div>
        </section>
        <section>
          <div className="jh-bar">
            <h2>Explore by district</h2>
            <button aria-expanded={expanded} aria-controls="jh-places"
              onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show less ↑" : "View all districts →"}
            </button>
          </div>
          <div className="jh-places" id="jh-places">
            {places.slice(0, expanded ? places.length : 4).map((d,i) =>
              <Link key={d} to={"/district/" + d.toLowerCase().replaceAll(" ", "-")}
                onClick={() => changeDistrict(d)}>
                {districtProfiles[d]?.image_url ? (
                  <img
                    src={districtImageUrl(districtProfiles[d].image_url)}
                    alt={districtProfiles[d].image_alt || d}
                    loading="lazy"
                    decoding="async"
                    style={{
                      width: "100%",
                      aspectRatio: "3.6",
                      display: "block",
                      objectFit: "cover"
                    }}
                    onError={event => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : i < 4 ? (
                  <i
                    aria-hidden="true"
                    style={{
                      backgroundPosition:
                        [3.5,35,66.5,97][i] + "% 94.9%"
                    }}
                  />
                ) : null}
                <strong>{d}</strong>
              </Link>
            )}
          </div>
        </section>
      </div>
      <section className="container section" id="listings" tabIndex={-1}>

        <SearchHistory
          history={history}
          onSelect={selectSearch}
          onRemove={item =>
            updateHistory(history.filter(value => value !== item))
          }
          onClear={() => updateHistory([])}
        />

        {!error && (
          <AdvancedSearch
            filterOptions={filterOptions}
            town={town}
            setTown={setTown}
            category={category}
            setCategory={setCategory}
            subcategory={subcategory}
            setSubcategory={setSubcategory}
            sort={sort}
            setSort={setSort}
            setSearch={setSearch}
            loading={loading}
            resultCount={count}
          />
        )}
        {loading ? <BusinessSkeleton count={6} /> :
          error ? <div className="as-error" role="alert">Directory unavailable. <button onClick={retry}>Try again</button></div> :
          <ListingResults
            district={district}
            onResetSearch={resetSearch}
            emptyContent={
              <SearchEmpty
                search={search}
                district={searchPlace}
                filtered={Boolean(town || category)}
                onReset={resetSearch}
                recovery={recovery}
                onRecover={recoverSearch}
              />
            }
            results={filteredResults} search={search}
            heading={search.trim()
              ? (searchContext?.ranked
                  ? "Top rated results in "
                  : "Search results in ") + searchPlace
              : "Local businesses in " + label}/>}
        {!loading && !error && (
          <SearchPagination
            page={page}
            totalPages={totalPages}
            count={count}
            pageSize={pageSize}
            onChange={setPage}
          />
        )}

        <Link className="outline-button" to="/explore/businesses">Explore businesses →</Link>
      </section>
      {isDistrictPage && children}
    </main>
  );
}
