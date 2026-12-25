import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { categories, countries, getInstruments, instruments, searchInstruments } from "./catalog.js";
import "./styles.css";

function readWatchlist() {
  try {
    const saved = JSON.parse(localStorage.getItem("market-ledger-watchlist") || "[]");
    return new Set(Array.isArray(saved) ? saved.filter((id) => instruments.some((instrument) => instrument.id === id)) : []);
  } catch {
    return new Set();
  }
}

function App() {
  const [countryId, setCountryId] = useState("IN");
  const [category, setCategory] = useState("Shares");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [watchlist, setWatchlist] = useState(readWatchlist);
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("market-ledger-theme") || "dark");

  const country = countries.find((item) => item.id === countryId) || countries[0];
  const selected = instruments.find((item) => item.id === selectedId) || null;
  const searchResults = useMemo(() => searchInstruments(query).slice(0, 8), [query]);
  const visibleInstruments = useMemo(() => {
    const list = watchlistOnly
      ? instruments.filter((instrument) => watchlist.has(instrument.id))
      : getInstruments(countryId, category);
    return query.trim()
      ? list.filter((instrument) => searchResults.some((result) => result.id === instrument.id))
      : list;
  }, [countryId, category, query, searchResults, watchlistOnly, watchlist]);

  function toggleWatchlist(instrumentId) {
    setWatchlist((current) => {
      const next = new Set(current);
      if (next.has(instrumentId)) next.delete(instrumentId);
      else next.add(instrumentId);
      localStorage.setItem("market-ledger-watchlist", JSON.stringify([...next]));
      return next;
    });
  }

  function changeTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("market-ledger-theme", next);
  }

  function chooseInstrument(instrument) {
    setSelectedId(instrument.id);
    setQuery("");
    setWatchlistOnly(false);
  }

  return (
    <main data-theme={theme}>
      <header className="masthead">
        <a className="brand" href="#" onClick={() => setSelectedId(null)} aria-label="Market Ledger home">
          <span className="brand-mark">ML</span>
          <span className="brand-copy">
            <strong>MARKET LEDGER</strong>
            <small>MARKET DATA, CLEARLY</small>
          </span>
        </a>
        <div className="header-actions">
          <span className="session-label">Market directory</span>
          <button className="theme-button" type="button" onClick={changeTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">EXPLORE THE MARKETS</p>
          <h1>Find your market.</h1>
          <p className="intro-copy">Choose a country, explore a category, and open an instrument.</p>
        </div>
        <label className="global-search">
          <span>Search every market</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setWatchlistOnly(false);
            }}
            placeholder="Company name or ticker"
            aria-label="Search all companies and tickers"
          />
          {query && (
            <div className="search-results" role="listbox" aria-label="Search results">
              {searchResults.length ? searchResults.map((instrument) => (
                <button key={instrument.id} type="button" role="option" onClick={() => chooseInstrument(instrument)}>
                  <span><strong>{instrument.name}</strong><small>{instrument.category} · {instrument.exchange || "Global"}</small></span>
                  <b>{instrument.symbol}</b>
                </button>
              )) : <p>No matching instruments in the directory.</p>}
            </div>
          )}
        </label>
      </section>

      <nav className="country-nav" aria-label="Choose country">
        {countries.map((item) => (
          <button
            key={item.id}
            type="button"
            className={countryId === item.id ? "active" : ""}
            aria-pressed={countryId === item.id}
            onClick={() => {
              setCountryId(item.id);
              setCategory("Shares");
              setSelectedId(null);
              setWatchlistOnly(false);
            }}
          >
            <span className="country-code">{item.flag}</span>{item.name}
          </button>
        ))}
        <span className="country-currency">{country.currency} · Local market</span>
      </nav>

      <div className="workspace">
        <aside className="category-rail" aria-label="Market categories">
          <p className="eyebrow">CATEGORIES</p>
          {categories.map((item, index) => (
            <button
              key={item}
              type="button"
              className={category === item && !watchlistOnly ? "active" : ""}
              aria-pressed={category === item && !watchlistOnly}
              onClick={() => {
                setCategory(item);
                setSelectedId(null);
                setWatchlistOnly(false);
              }}
            >
              <span className="category-index">{String(index + 1).padStart(2, "0")}</span>{item}
              {item === "Crypto" || item === "Forex" ? <span className="global-tag">GLOBAL</span> : null}
            </button>
          ))}
          <div className="rail-divider" />
          <button
            type="button"
            className={watchlistOnly ? "active" : ""}
            aria-pressed={watchlistOnly}
            onClick={() => {
              setWatchlistOnly(true);
              setSelectedId(null);
            }}
          >
            <span className="category-index">☆</span>My watchlist
            <span className="watch-count">{watchlist.size}</span>
          </button>
        </aside>

        <section className="market-content">
          {selected ? (
            <section className="instrument-detail">
              <button className="back-link" type="button" onClick={() => setSelectedId(null)}>← Back to instruments</button>
              <div className="instrument-heading">
                <div>
                  <p className="eyebrow">{selected.category} · {selected.exchange || "GLOBAL"}</p>
                  <h2>{selected.name}</h2>
                  <p className="instrument-symbol">{selected.symbol} <span>·</span> {selected.currency || country.currency}</p>
                </div>
                <button
                  className={`watch-button ${watchlist.has(selected.id) ? "saved" : ""}`}
                  type="button"
                  onClick={() => toggleWatchlist(selected.id)}
                >
                  {watchlist.has(selected.id) ? "★ In watchlist" : "☆ Add to watchlist"}
                </button>
              </div>
              <div className="data-unavailable">
                <span className="unavailable-icon">↗</span>
                <h3>Live market data is not connected yet</h3>
                <p>No price or chart is shown until a verified market-data source is available. Crypto charts are planned for Stage 2.</p>
              </div>
            </section>
          ) : (
            <>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{watchlistOnly ? "YOUR SAVED MARKETS" : `${country.name.toUpperCase()} · ${category.toUpperCase()}`}</p>
                  <h2>{watchlistOnly ? "My watchlist" : category}</h2>
                </div>
                <span className="instrument-count">{visibleInstruments.length} instruments</span>
              </div>
              {visibleInstruments.length ? (
                <div className="instrument-grid">
                  {visibleInstruments.map((instrument) => (
                    <article className="instrument-card" key={instrument.id}>
                      <button className="instrument-open" type="button" onClick={() => setSelectedId(instrument.id)}>
                        <span className="instrument-exchange">{instrument.exchange || "GLOBAL"} <span>·</span> {instrument.category}</span>
                        <strong>{instrument.name}</strong>
                        <span className="instrument-ticker">{instrument.symbol}</span>
                        <span className="instrument-currency">Quote currency: {instrument.currency || country.currency}</span>
                      </button>
                      <button
                        className={`card-star ${watchlist.has(instrument.id) ? "saved" : ""}`}
                        type="button"
                        aria-label={`${watchlist.has(instrument.id) ? "Remove" : "Add"} ${instrument.name} ${watchlist.has(instrument.id) ? "from" : "to"} watchlist`}
                        onClick={() => toggleWatchlist(instrument.id)}
                      >
                        {watchlist.has(instrument.id) ? "★" : "☆"}
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>{watchlistOnly ? "Your watchlist is empty" : "No instruments listed yet"}</h3>
                  <p>{watchlistOnly ? "Save an instrument with the star to keep it here in this browser." : "This category has no listed instruments for this market yet."}</p>
                </div>
              )}
              <p className="directory-note">Directory symbols are identifiers only—not prices or recommendations. Global crypto and forex listings are available in every country.</p>
            </>
          )}
        </section>
      </div>

      <footer className="site-footer">
        <span>MARKET LEDGER</span>
        <span>Prices appear only when verified live data sources are connected.</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
