import { useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { districts } from "../state/districts.js";
import { buildSearchSuggestions } from "../services/searchSuggestions.mjs";
import "../styles/searchAutocomplete.css";

export default function SearchAutocomplete({
    district,
    search,
    setSearch,
    history = [],
    results = [],
    loading = false,
    onSelect,
    icon,
}) {
    const navigate = useNavigate();
    const input = useRef(null);
    const listId = useId();

    const [opened, setOpened] = useState(false);
    const [activeKey, setActiveKey] = useState("");

    const suggestions = buildSearchSuggestions({
        query: search,
        district,
        districts,
        history,
        results,
    });

    const activeIndex = suggestions.findIndex(
        item => item.key === activeKey
    );

    const expanded = opened && (
        suggestions.length > 0 ||
        (search.trim().length >= 2 && loading)
    );

    function choose(item) {
        setOpened(false);
        setActiveKey("");

        if (item.type === "business") {
            navigate(`/business/${item.id}`);
            return;
        }

        onSelect(item.query);
    }

    function handleKey(event) {
        if (event.nativeEvent.isComposing) return;

        if (event.key === "Escape") {
            setOpened(false);
            setActiveKey("");
            event.preventDefault();
            return;
        }

        if (
            event.key === "ArrowDown" ||
            event.key === "ArrowUp"
        ) {
            if (!suggestions.length) return;

            event.preventDefault();
            setOpened(true);

            const step = event.key === "ArrowDown" ? 1 : -1;

            const next = activeIndex < 0
                ? step === 1 ? 0 : suggestions.length - 1
                : (activeIndex + step + suggestions.length)
                    % suggestions.length;

            setActiveKey(suggestions[next].key);
            return;
        }

        if (event.key === "Enter") {
            if (expanded && activeIndex >= 0) {
                event.preventDefault();
                choose(suggestions[activeIndex]);
            } else {
                setOpened(false);
                setActiveKey("");
            }
        }
    }

    return (
        <div
            className="jh-keyword ls-search-box"
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setOpened(false);
                    setActiveKey("");
                }
            }}
        >
            {icon}

            <label>
                <small>What are you looking for?</small>

                <input
                    ref={input}
                    type="search"
                    role="combobox"
                    aria-label="Search businesses and local services"
                    aria-autocomplete="list"
                    aria-expanded={expanded}
                    aria-controls={expanded ? listId : undefined}
                    aria-activedescendant={
                        expanded && activeIndex >= 0
                            ? `${listId}-${activeIndex}`
                            : undefined
                    }
                    autoComplete="off"
                    maxLength={150}
                    placeholder="Businesses, towns or services"
                    value={search}
                    onFocus={() => setOpened(true)}
                    onChange={event => {
                        setSearch(event.target.value);
                        setOpened(true);
                        setActiveKey("");
                    }}
                    onKeyDown={handleKey}
                />
            </label>

            {search && (
                <button
                    className="jh-cross"
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                        setSearch("");
                        setActiveKey("");
                        setOpened(true);
                        input.current.focus();
                    }}
                >
                    &times;
                </button>
            )}

            {expanded && (
                <div className="ls-search-popup">
                    <ul id={listId} role="listbox">
                        {suggestions.map((item, index) => (
                            <li
                                key={item.key}
                                id={`${listId}-${index}`}
                                role="option"
                                aria-selected={activeIndex === index}
                                onMouseDown={event => event.preventDefault()}
                                onClick={() => choose(item)}
                            >
                                <span
                                    className="ls-suggestion-icon"
                                    aria-hidden="true"
                                >
                                    {item.type === "business"
                                        ? "\u25A0"
                                        : item.type === "history"
                                            ? "\u21BA"
                                            : "\u2315"}
                                </span>

                                <span className="ls-suggestion-text">
                                    <strong>{item.label}</strong>
                                    <small>{item.description}</small>
                                </span>

                                <span aria-hidden="true">
                                    &rarr;
                                </span>
                            </li>
                        ))}
                    </ul>

                    {search.trim().length >= 2 && loading && (
                        <div className="ls-search-loading" role="status">
                            Finding local businesses...
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
