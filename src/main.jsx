import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { categories, countries, getInstruments, getMarketPair, instruments, searchInstruments } from "./catalog.js";
import { candleFromStream, fetchBinanceCandles, fetchBinanceSnapshot, timeframes } from "./marketData.js";
import { fetchMoveNews } from "./news.js";
import NewsContextWidget from "./NewsContextWidget.jsx";
import CompanyFundamentals from "./CompanyFundamentals.jsx";
import CompanySources from "./CompanySources.jsx";
import FinanceResources from "./FinanceResources.jsx";
import MarketChart from "./MarketChart.jsx";
import MarketNews from "./MarketNews.jsx";
import PreciousMetalQuote from "./PreciousMetalQuote.jsx";
import WidgetErrorBoundary from "./WidgetErrorBoundary.jsx";
import { applyPageMetadata, createPageMetadata, getStockIdFromPath, stockPagePath } from "./seo.js";
import supplyChain from "./supplyChain.json";
import "./styles.css";

const beginnerGuides = [
  { name: "Volume", text: "How much of the asset traded in each candle; it is activity, not a direction forecast." },
  { name: "SMA 20", text: "The average closing price across the latest 20 candles, which smooths short-term price swings." },
  { name: "RSI 14", text: "A momentum scale from 0 to 100. Readings above 70 or below 30 can signal strong moves, not guaranteed reversals." },
  { name: "MACD", text: "Compares shorter- and longer-term price averages to show changes in momentum; it can lag the market." },
];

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

function readSelectedStockId() {
  const stockId = getStockIdFromPath(window.location.pathname);
  return instruments.find((instrument) => instrument.id === stockId && instrument.category === "Shares")?.id || null;
}

function App() {
  const [countryId, setCountryId] = useState("IN");
  const [category, setCategory] = useState("Shares");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(readSelectedStockId);
  const [watchlist, setWatchlist] = useState(readWatchlist);
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("market-ledger-theme") === "light" ? "light" : "dark");
  const [beginnerMode, setBeginnerMode] = useState(() => localStorage.getItem("market-ledger-beginner") === "true");
  const [supplyChainView, setSupplyChainView] = useState(false);
  const [financeDirectoryView, setFinanceDirectoryView] = useState(false);
  const [newsView, setNewsView] = useState(false);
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
  const [snapshotData, setSnapshotData] = useState([]);
  const [snapshotLoading, setSnapshotLoading] = useState(true);
  const [snapshotError, setSnapshotError] = useState("");
  const [snapshotUpdated, setSnapshotUpdated] = useState(null);
  const [moveNews, setMoveNews] = useState({ status: "idle", articles: [], error: "" });

  const country = countries.find((item) => item.id === countryId) || countries[0];
  const selected = instruments.find((item) => item.id === selectedId) || null;
  const marketPair = getMarketPair(selected, countryId);
  const isCrypto = selected?.category === "Crypto";
  const cryptoMarkets = getInstruments(countryId, "Crypto");
  const comparisonInstrument = cryptoMarkets.find((instrument) => instrument.id === compareId) || null;
  const comparisonPair = getMarketPair(comparisonInstrument, countryId);
  const quoteCurrency = marketPair?.currency || country.currency;
  const snapshotBySymbol = new Map(snapshotData.map((item) => [item.symbol, item]));
  const snapshotRows = cryptoMarkets.flatMap((instrument) => {
    const pair = getMarketPair(instrument, countryId);
    const ticker = snapshotBySymbol.get(pair.symbol);
    return ticker ? [{ instrument, pair, ticker }] : [];
  });
  const sortedSnapshotRows = [...snapshotRows].sort((a, b) => b.ticker.priceChangePercent - a.ticker.priceChangePercent);
  const topCryptoGainer = sortedSnapshotRows[0] || null;
  const topCryptoLoser = sortedSnapshotRows.at(-1) || null;
  const gainerLabel = topCryptoGainer?.ticker.priceChangePercent >= 0 ? "Top crypto gainer" : "Least-declining crypto";
  const loserLabel = topCryptoLoser?.ticker.priceChangePercent <= 0 ? "Top crypto loser" : "Smallest crypto gainer";
  const selectedTicker = marketPair ? snapshotBySymbol.get(marketPair.symbol) : null;
  const selectedDayMove = selectedTicker?.priceChangePercent ?? null;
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
    applyPageMetadata(createPageMetadata(selected));
  }, [selected]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const syncSelectionFromLocation = () => {
      const stockId = readSelectedStockId();
      if (!stockId && window.location.pathname !== "/") {
        window.history.replaceState(null, "", "/");
      }
      setSelectedId(stockId);
      setSupplyChainView(false);
      setFinanceDirectoryView(false);
      setNewsView(false);
      setWatchlistOnly(false);
    };
    if (!readSelectedStockId() && window.location.pathname !== "/") {
      window.history.replaceState(null, "", "/");
    }
    window.addEventListener("popstate", syncSelectionFromLocation);
    return () => window.removeEventListener("popstate", syncSelectionFromLocation);
  }, []);

  useEffect(() => {
    const pairs = getInstruments(countryId, "Crypto")
      .map((instrument) => getMarketPair(instrument, countryId));
    const symbols = pairs.map((pair) => pair.symbol);
    const inverseSymbols = pairs.filter((pair) => pair.inverse).map((pair) => pair.symbol);
    const controller = new AbortController();
    let firstRequest = true;
    setSnapshotData([]);
    setSnapshotError("");
    setSnapshotUpdated(null);
    setSnapshotLoading(true);

    const refresh = async () => {
      try {
        const nextSnapshot = await fetchBinanceSnapshot(symbols, controller.signal, inverseSymbols);
        setSnapshotData(nextSnapshot);
        setSnapshotUpdated(new Date());
        setSnapshotError("");
      } catch (failure) {
        if (failure.name !== "AbortError") setSnapshotError(failure.message);
      } finally {
        if (!controller.signal.aborted) setSnapshotLoading(false);
        firstRequest = false;
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [countryId]);

  useEffect(() => {
    if (!selected || !isCrypto) {
      setMoveNews({ status: "idle", articles: [], error: "" });
      return undefined;
    }
    if (!Number.isFinite(selectedDayMove)) {
      setMoveNews({ status: "unavailable", articles: [], error: "" });
      return undefined;
    }
    if (Math.abs(selectedDayMove) < 5) {
      setMoveNews({ status: "below-threshold", articles: [], error: "" });
      return undefined;
    }

    const controller = new AbortController();
    setMoveNews({ status: "loading", articles: [], error: "" });
    fetchMoveNews(selected.newsTerm, controller.signal)
      .then((articles) => setMoveNews({ status: "loaded", articles, error: "" }))
      .catch((failure) => {
        if (failure.name !== "AbortError") {
          setMoveNews({ status: "error", articles: [], error: failure.message });
        }
      });
    return () => controller.abort();
  }, [selected?.id, selected?.newsTerm, isCrypto, selectedDayMove]);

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
        const nextCandles = await fetchBinanceCandles(marketPair.symbol, chartFrame, controller.signal, marketPair.inverse);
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
  }, [selected?.id, marketPair?.symbol, marketPair?.inverse, chartFrame, isCrypto]);

  useEffect(() => {
    if (!selected || !isCrypto || !comparisonInstrument) {
      setCompareCandles([]);
      setCompareError("");
      return undefined;
    }
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const nextCandles = await fetchBinanceCandles(comparisonPair.symbol, chartFrame, controller.signal, comparisonPair.inverse);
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
  }, [selected?.id, isCrypto, comparisonPair?.symbol, comparisonPair?.inverse, chartFrame]);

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
          const update = candleFromStream(message.k, marketPair.inverse);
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
  }, [selected?.id, marketPair?.symbol, marketPair?.inverse, isCrypto, chartFrame]);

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
    setSupplyChainView(false);
    setFinanceDirectoryView(false);
    setNewsView(false);
    const nextPath = stockPagePath(instrument);
    if (window.location.pathname !== nextPath) window.history.pushState(null, "", nextPath);
    setSelectedId(instrument.id);
    setChartFrame("1D");
    setQuery("");
    setWatchlistOnly(false);
  }

  function returnToDirectory() {
    if (window.location.pathname !== "/") window.history.pushState(null, "", "/");
    setSelectedId(null);
  }

  function toggleBeginnerMode() {
    const next = !beginnerMode;
    setBeginnerMode(next);
    localStorage.setItem("market-ledger-beginner", String(next));
  }

  return (
    <main data-theme={theme}>
      <header className="masthead">
        <a className="brand" href="/" onClick={(event) => { event.preventDefault(); returnToDirectory(); setSupplyChainView(false); setFinanceDirectoryView(false); setNewsView(false); }} aria-label="TradeX home">
          <img className="brand-logo" src="/tradex-logo.png" alt="" />
          <span className="brand-copy">
            <strong>TradeX</strong>
            <small>MARKET DATA, CLEARLY</small>
          </span>
        </a>
        <div className="header-actions">
          <span className="session-label">Market directory</span>
          <button className={`theme-button beginner-toggle ${beginnerMode ? "active" : ""}`} type="button" onClick={toggleBeginnerMode} aria-pressed={beginnerMode}>
            {beginnerMode ? "Beginner: on" : "Beginner mode"}
          </button>
          <button className="theme-button" type="button" onClick={changeTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} aria-pressed={theme === "light"}>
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
              returnToDirectory();
              setSupplyChainView(false);
              setFinanceDirectoryView(false);
              setNewsView(false);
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
              className={category === item && !watchlistOnly && !supplyChainView && !financeDirectoryView && !newsView ? "active" : ""}
              aria-pressed={category === item && !watchlistOnly && !supplyChainView && !financeDirectoryView && !newsView}
              onClick={() => {
                setCategory(item);
                returnToDirectory();
                setSupplyChainView(false);
                setFinanceDirectoryView(false);
                setNewsView(false);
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
              returnToDirectory();
              setSupplyChainView(false);
              setFinanceDirectoryView(false);
              setNewsView(false);
            }}
          >
            <span className="category-index">☆</span>My watchlist
            <span className="watch-count">{watchlist.size}</span>
          </button>
          <button
            type="button"
            className={newsView ? "active" : ""}
            aria-pressed={newsView}
            onClick={() => {
              setNewsView(true);
              setSupplyChainView(false);
              setFinanceDirectoryView(false);
              returnToDirectory();
              setWatchlistOnly(false);
              setQuery("");
            }}
          >
            <span className="category-index">▤</span>News
          </button>
          <button
            type="button"
            className={supplyChainView ? "active" : ""}
            aria-pressed={supplyChainView}
            onClick={() => {
              setSupplyChainView(true);
              setFinanceDirectoryView(false);
              setNewsView(false);
              returnToDirectory();
              setWatchlistOnly(false);
            }}
          >
            <span className="category-index">↗</span>Supply chain
          </button>
          <button
            type="button"
            className={financeDirectoryView ? "active" : ""}
            aria-pressed={financeDirectoryView}
            onClick={() => {
              setFinanceDirectoryView(true);
              setSupplyChainView(false);
              setNewsView(false);
              returnToDirectory();
              setWatchlistOnly(false);
              setQuery("");
            }}
          >
            <span className="category-index">§</span>Finance laws &amp; data
          </button>
        </aside>

        <section className="market-content">
          {newsView ? (
            <WidgetErrorBoundary
              title="Market news unavailable"
              message="The news feed could not be displayed. You can continue using the rest of TradeX."
            >
              <MarketNews />
            </WidgetErrorBoundary>
          ) : financeDirectoryView ? (
            <FinanceResources />
          ) : supplyChainView ? (
            <section className="supply-chain-view">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">SOURCED RELATIONSHIPS</p>
                  <h2>Supply chain links</h2>
                </div>
                <span className="instrument-count">{supplyChain.length} links</span>
              </div>
              <p className="supply-chain-note">A small, editable reference map—not a complete supply-chain model. Each relationship links to its source; listed instruments are identifiers, not price data.</p>
              <div className="supply-chain-grid">
                {supplyChain.map((link) => {
                  const company = instruments.find((instrument) => instrument.id === link.instrumentId);
                  return (
                    <article className="supply-chain-card" key={link.id}>
                      <span className="supply-material">{link.material}</span>
                      <strong>{link.relationship}</strong>
                      <p>{link.detail}</p>
                      {company && (
                        <button type="button" className="supply-company" onClick={() => chooseInstrument(company)}>
                          {company.name} · {company.symbol}
                        </button>
                      )}
                      <a href={link.sourceUrl} target="_blank" rel="noreferrer">{link.sourceName} ↗</a>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : selected ? (
            <section className="instrument-detail">
              <button className="back-link" type="button" onClick={returnToDirectory}>← Back to instruments</button>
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
                  <WidgetErrorBoundary
                    key={selected.id}
                    title="News context unavailable"
                    message="This news panel could not be displayed. The rest of the market page is still available."
                  >
                    <NewsContextWidget moveNews={moveNews} selectedDayMove={selectedDayMove} />
                  </WidgetErrorBoundary>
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
                  {beginnerMode && (
                    <section className="beginner-guides" aria-label="Indicator explanations">
                      <strong>Indicator guide</strong>
                      {beginnerGuides.map((guide) => <p key={guide.name}><b>{guide.name}:</b> {guide.text}</p>)}
                    </section>
                  )}
                  {marketError && <div className="data-warning">Market data refresh failed: {marketError}{candles.length ? " · Showing the last successful response." : ""}</div>}
                  {compareError && <div className="data-warning">Comparison data unavailable: {compareError}</div>}
                  {candles.length ? (
                    <WidgetErrorBoundary
                      key={selected.id}
                      title="Chart unavailable"
                      message="This chart could not be displayed. The rest of the market page is still available."
                    >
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
                    </WidgetErrorBoundary>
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
              ) : selected.category === "Precious Metals" ? (
                <PreciousMetalQuote instrument={selected} />
              ) : selected.secCik ? (
                <CompanyFundamentals
                  instrument={selected}
                  proxyUrl={import.meta.env.VITE_SEC_PROXY_URL || ""}
                />
              ) : (
                <div className="data-unavailable">
                  <span className="unavailable-icon">↗</span>
                  <h3>Verified data is not connected yet</h3>
                  <p>No price or company-filing data is shown for this listing. A live share quote requires a separate provider with confirmed public-display rights.</p>
                </div>
              )}
              {!isCrypto && !["Forex", "Indices", "Precious Metals"].includes(selected.category) && selected.exchange !== "Private" && (
                <CompanySources instrument={selected} />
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
              {!watchlistOnly && (
                <section className="snapshot-section" aria-live="polite">
                  <div className="snapshot-heading">
                    <div>
                      <p className="eyebrow">COUNTRY SNAPSHOT · AVAILABLE LIVE DATA</p>
                      <h3>{country.name} crypto pulse</h3>
                    </div>
                    <span>{snapshotUpdated ? `Updated ${snapshotUpdated.toLocaleTimeString()}` : snapshotLoading ? "Loading…" : "Waiting for data"}</span>
                  </div>
                  <p className="snapshot-caption">24-hour Binance Spot moves for the listed crypto pairs only; this is not a full country-market ranking.</p>
                  {snapshotError && <p className="snapshot-unavailable">Snapshot refresh failed: {snapshotError}{snapshotRows.length ? " · Showing the last successful data." : ""}</p>}
                  {snapshotRows.length ? (
                    <>
                      <div className="snapshot-leaders">
                        <p>{gainerLabel} <strong>{topCryptoGainer.instrument.name} · {topCryptoGainer.ticker.priceChangePercent > 0 ? "+" : ""}{topCryptoGainer.ticker.priceChangePercent.toFixed(2)}%</strong></p>
                        <p>{loserLabel} <strong>{topCryptoLoser.instrument.name} · {topCryptoLoser.ticker.priceChangePercent > 0 ? "+" : ""}{topCryptoLoser.ticker.priceChangePercent.toFixed(2)}%</strong></p>
                      </div>
                      <div className="snapshot-grid">
                        {sortedSnapshotRows.map(({ instrument, pair, ticker }) => (
                        <button
                          type="button"
                          className={`snapshot-tile ${ticker.priceChangePercent >= 0 ? "positive" : "negative"}`}
                          key={ticker.symbol}
                          onClick={() => chooseInstrument(instrument)}
                        >
                          <span>{instrument.name}</span>
                          <strong>{ticker.priceChangePercent > 0 ? "+" : ""}{ticker.priceChangePercent.toFixed(2)}%</strong>
                          <small>{formatPrice(ticker.lastPrice, pair.currency)} · {pair.displaySymbol}</small>
                        </button>
                        ))}
                      </div>
                    </>
                  ) : <p className="snapshot-unavailable">{snapshotLoading ? "Loading verified Binance ticker data…" : "No valid live crypto snapshot is available."}</p>}
                  <p className="snapshot-note">Equity gainers, losers, and sector heatmap are unavailable: this free-only version has no verified public-display stock feed.</p>
                </section>
              )}
              {visibleInstruments.length ? (
                <div className="instrument-grid">
                  {visibleInstruments.map((instrument) => (
                    <article className="instrument-card" key={instrument.id}>
                      <button className="instrument-open" type="button" onClick={() => chooseInstrument(instrument)}>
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
        <span>TradeX</span>
        <span>Only verified public market feeds are displayed; other prices remain unavailable.</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
