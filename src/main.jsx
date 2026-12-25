import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { categories, countries, getInstruments, getMarketPair, instruments, searchInstruments } from "./catalog.js";
import { candleFromStream, fetchBinanceCandles, timeframes } from "./marketData.js";
import MarketChart from "./MarketChart.jsx";
import "./styles.css";

function readWatchlist() {
  try {
    const saved = JSON.parse(localStorage.getItem("market-ledger-watchlist") || "[]");
    return new Set(Array.isArray(saved) ? saved.filter((id) => instruments.some((instrument) => instrument.id === id)) : []);
  } catch {
    return new Set();
  }
}

function formatPrice(value, currency) {
  if (!Number.isFinite(value)) return "Unavailable";
  const decimals = value >= 1000 ? 2 : value >= 1 ? 4 : 8;
  return `${currency} ${value.toLocaleString(undefined, { maximumFractionDigits: decimals })}`;
}

function App() {
  const [countryId, setCountryId] = useState("IN");
  const [category, setCategory] = useState("Shares");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [watchlist, setWatchlist] = useState(readWatchlist);
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("market-ledger-theme") || "dark");
  const [chartType, setChartType] = useState("Candles");
  const [chartFrame, setChartFrame] = useState("1D");
  const [showVolume, setShowVolume] = useState(true);
  const [showSma, setShowSma] = useState(true);
  const [showRsi, setShowRsi] = useState(true);
  const [showMacd, setShowMacd] = useState(true);
  const [candles, setCandles] = useState([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState("");
  const [marketUpdated, setMarketUpdated] = useState(null);
  const [streamStatus, setStreamStatus] = useState("idle");
  const [compareId, setCompareId] = useState("");
  const [compareCandles, setCompareCandles] = useState([]);
  const [compareError, setCompareError] = useState("");

  const country = countries.find((item) => item.id === countryId) || countries[0];
  const selected = instruments.find((item) => item.id === selectedId) || null;
  const marketPair = getMarketPair(selected, countryId);
  const isCrypto = selected?.category === "Crypto";
  const cryptoMarkets = getInstruments(countryId, "Crypto");
  const comparisonInstrument = cryptoMarkets.find((instrument) => instrument.id === compareId) || null;
  const comparisonPair = getMarketPair(comparisonInstrument, countryId);
  const quoteCurrency = marketPair?.currency || country.currency;
  const searchResults = useMemo(() => searchInstruments(query).slice(0, 8), [query]);
  const visibleInstruments = useMemo(() => {
    const list = watchlistOnly
      ? instruments.filter((instrument) => watchlist.has(instrument.id))
      : getInstruments(countryId, category);
    return query.trim()
      ? list.filter((instrument) => searchResults.some((result) => result.id === instrument.id))
      : list;
  }, [countryId, category, query, searchResults, watchlistOnly, watchlist]);

  useEffect(() => {
    setCompareId("");
    setCompareCandles([]);
    setCompareError("");
    if (!selected || !isCrypto) {
      setCandles([]);
      setMarketError("");
      setMarketUpdated(null);
      setMarketLoading(false);
      setStreamStatus("idle");
      return undefined;
    }

    const controller = new AbortController();
    let firstRequest = true;
    const refresh = async () => {
      if (firstRequest) setMarketLoading(true);
      try {
        const nextCandles = await fetchBinanceCandles(marketPair.symbol, chartFrame, controller.signal);
        setCandles(nextCandles);
        setMarketUpdated(new Date());
        setMarketError("");
      } catch (failure) {
        if (failure.name !== "AbortError") setMarketError(failure.message);
      } finally {
        firstRequest = false;
        setMarketLoading(false);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [selected?.id, marketPair?.symbol, chartFrame, isCrypto]);

  useEffect(() => {
    if (!selected || !isCrypto || !comparisonInstrument) {
      setCompareCandles([]);
      setCompareError("");
      return undefined;
    }
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const nextCandles = await fetchBinanceCandles(comparisonPair.symbol, chartFrame, controller.signal);
        setCompareCandles(nextCandles);
        setCompareError("");
      } catch (failure) {
        if (failure.name !== "AbortError") {
          setCompareCandles([]);
          setCompareError(failure.message);
        }
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [selected?.id, isCrypto, comparisonPair?.symbol, chartFrame]);

  useEffect(() => {
    if (!selected || !isCrypto) return undefined;
    let stopped = false;
    let socket;
    let retryTimer;
    let connectTimer;
    const interval = timeframes[chartFrame].interval;

    function connect() {
      if (stopped) return;
      setStreamStatus("connecting");
      socket = new WebSocket(`wss://stream.binance.com:9443/ws/${marketPair.symbol.toLowerCase()}@kline_${interval}`);
      connectTimer = window.setTimeout(() => {
        if (socket.readyState !== WebSocket.OPEN) {
          socket.close();
          if (!stopped) setStreamStatus("rest");
        }
      }, 10_000);
      socket.onopen = () => {
        if (stopped) return;
        window.clearTimeout(connectTimer);
        setStreamStatus("live");
      };
      socket.onmessage = (event) => {
        if (stopped) return;
        try {
          const message = JSON.parse(event.data);
          const update = candleFromStream(message.k);
          if (!update) return;
          setCandles((current) => {
            if (!current.length) return [update];
            const last = current[current.length - 1];
            if (update.time < last.time) return current;
            const next = update.time === last.time
              ? [...current.slice(0, -1), update]
              : [...current, update];
            return next.slice(-timeframes[chartFrame].limit);
          });
          setMarketUpdated(new Date());
          setMarketError("");
        } catch {
          if (!stopped) setStreamStatus("rest");
        }
      };
      socket.onerror = () => {
        if (!stopped) setStreamStatus("rest");
      };
      socket.onclose = () => {
        if (stopped) return;
        window.clearTimeout(connectTimer);
        setStreamStatus("rest");
        retryTimer = window.setTimeout(connect, 30_000);
      };
    }

    connect();
    return () => {
      stopped = true;
      window.clearTimeout(connectTimer);
      window.clearTimeout(retryTimer);
      socket?.close();
    };
  }, [selected?.id, marketPair?.symbol, isCrypto, chartFrame]);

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
    setChartFrame("1D");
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
                  <p className="instrument-symbol">{marketPair.displaySymbol} <span>·</span> {quoteCurrency}</p>
                </div>
                <button
                  className={`watch-button ${watchlist.has(selected.id) ? "saved" : ""}`}
                  type="button"
                  onClick={() => toggleWatchlist(selected.id)}
                >
                  {watchlist.has(selected.id) ? "★ In watchlist" : "☆ Add to watchlist"}
                </button>
              </div>
              {isCrypto ? (
                <>
                  <section className="market-summary">
                    {candles.length ? (
                      <>
                        <div><span>LAST PRICE</span><strong>{formatPrice(candles.at(-1).close, quoteCurrency)}</strong></div>
                        <div><span>PERIOD HIGH</span><strong>{formatPrice(Math.max(...candles.map((candle) => candle.high)), quoteCurrency)}</strong></div>
                        <div><span>PERIOD LOW</span><strong>{formatPrice(Math.min(...candles.map((candle) => candle.low)), quoteCurrency)}</strong></div>
                        <div><span>PERIOD MOVE</span><strong className={candles.at(-1).close >= candles[0].open ? "positive-value" : "negative-value"}>
                          {((candles.at(-1).close / candles[0].open - 1) * 100).toFixed(2)}%
                        </strong></div>
                      </>
                    ) : <p>{marketLoading ? "Loading verified Binance market data…" : "Price statistics are unavailable until Binance returns market data."}</p>}
                  </section>
                  <div className="chart-toolbar">
                    <div className="chart-types" aria-label="Chart type">
                      {["Candles", "Line", "Area"].map((type) => (
                        <button key={type} type="button" className={chartType === type ? "active" : ""} onClick={() => setChartType(type)}>{type}</button>
                      ))}
                    </div>
                    <div className="timeframes" aria-label="Chart timeframe">
                      {Object.keys(timeframes).map((frame) => (
                        <button key={frame} type="button" className={chartFrame === frame ? "active" : ""} onClick={() => setChartFrame(frame)}>{frame}</button>
                      ))}
                    </div>
                  </div>
                  <div className="indicator-toolbar">
                    <label><input type="checkbox" checked={showVolume} onChange={(event) => setShowVolume(event.target.checked)} />Volume</label>
                    <label><input type="checkbox" checked={showSma} onChange={(event) => setShowSma(event.target.checked)} />SMA 20</label>
                    <label><input type="checkbox" checked={showRsi} onChange={(event) => setShowRsi(event.target.checked)} />RSI 14</label>
                    <label><input type="checkbox" checked={showMacd} onChange={(event) => setShowMacd(event.target.checked)} />MACD</label>
                    <label className="compare-select">Compare
                      <select value={compareId} onChange={(event) => setCompareId(event.target.value)}>
                        <option value="">None</option>
                        {cryptoMarkets.filter((instrument) => instrument.id !== selected.id).map((instrument) => (
                          <option key={instrument.id} value={instrument.id}>{getMarketPair(instrument, countryId).displaySymbol}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {marketError && <div className="data-warning">Market data refresh failed: {marketError}{candles.length ? " · Showing the last successful response." : ""}</div>}
                  {compareError && <div className="data-warning">Comparison data unavailable: {compareError}</div>}
                  {candles.length ? (
                    <MarketChart
                      candles={candles}
                      chartType={chartType}
                      theme={theme}
                      showVolume={showVolume}
                      showSma={showSma}
                      showRsi={showRsi}
                      showMacd={showMacd}
                      comparison={comparisonInstrument && compareCandles.length ? {
                        candles: compareCandles,
                        name: comparisonInstrument.name,
                        primarySymbol: marketPair.displaySymbol,
                        symbol: comparisonPair.displaySymbol,
                        primaryName: selected.name,
                      } : null}
                      currency={quoteCurrency}
                    />
                  ) : (
                    <div className="data-unavailable">
                      <span className="unavailable-icon">↗</span>
                      <h3>{marketLoading ? "Loading real market data" : "Real market data unavailable"}</h3>
                      <p>{marketError || "No price is displayed until Binance returns verified spot candles. Check again shortly."}</p>
                    </div>
                  )}
                  <div className="source-line">
                    <span className={`source-indicator ${streamStatus === "live" ? "connected" : ""}`} />
                    <span>Source: Binance Spot public market data</span>
                    <span>{streamStatus === "live" ? "Live kline stream" : "REST refresh · stream unavailable"}</span>
                    <span>{streamStatus === "live" ? "Timing: exchange stream; network delay can vary" : "Timing: REST poll every 60 seconds"}</span>
                    <span>{marketUpdated ? `Updated ${marketUpdated.toLocaleString()}` : "Waiting for data"}</span>
                    <span>Quote: {quoteCurrency}</span>
                  </div>
                </>
              ) : (
                <div className="data-unavailable">
                  <span className="unavailable-icon">↗</span>
                  <h3>Verified price data is not connected yet</h3>
                  <p>No price or chart is shown for this market. Shares, forex, and metals will be added after data-provider coverage and display terms are reviewed.</p>
                </div>
              )}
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
                        <span className="instrument-ticker">{getMarketPair(instrument, countryId).displaySymbol}</span>
                        <span className="instrument-currency">Quote currency: {getMarketPair(instrument, countryId).currency || country.currency}</span>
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
