import { useEffect, useState } from "react";
import { instruments } from "./catalog.js";
import { fetchInstrumentNews, fetchMarketNews } from "./news.js";
import { recognizedNewsSources } from "./newsSources.js";

export default function MarketNews() {
  const [instrumentId, setInstrumentId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [articles, setArticles] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const selectedInstrument = instruments.find((instrument) => instrument.id === instrumentId) || null;

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setError("");

    const request = selectedInstrument
      ? fetchInstrumentNews(selectedInstrument.newsTerm || selectedInstrument.name, controller.signal)
      : fetchMarketNews(instruments, controller.signal);
    request.then((nextArticles) => {
      setArticles(nextArticles);
      setStatus("loaded");
    }).catch((failure) => {
      if (failure.name !== "AbortError") {
        setArticles([]);
        setError(failure.message);
        setStatus("error");
      }
    });

    return () => controller.abort();
  }, [selectedInstrument?.id, retry]);
  const visibleArticles = articles.filter((article) => !sourceId || article.sourceId === sourceId);

  return (
    <section className="market-news-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow">LATEST MARKET COVERAGE</p>
          <h2>News</h2>
        </div>
        <span className="instrument-count">{selectedInstrument ? selectedInstrument.name : "All tracked markets"}</span>
      </div>
      <p className="market-news-intro">
        Recent headlines matching the directory’s listed companies, crypto assets, currencies, and indices.
        Coverage is provided by GDELT and may be incomplete. Open a headline to read the full story at its publisher;
        headlines are context, not investment advice.
      </p>
      <div className="market-news-filters">
        <label className="market-news-filter">
          <span>Filter by instrument</span>
          <select value={instrumentId} onChange={(event) => setInstrumentId(event.target.value)}>
            <option value="">All tracked markets</option>
            {instruments.map((instrument) => (
              <option key={instrument.id} value={instrument.id}>
                {instrument.name} ({instrument.symbol})
              </option>
            ))}
          </select>
        </label>
        <label className="market-news-filter">
          <span>Filter by publisher</span>
          <select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
            <option value="">All recognized publishers</option>
            {recognizedNewsSources.map((source) => (
              <option key={source.id} value={source.id}>{source.name}</option>
            ))}
          </select>
        </label>
      </div>

      {status === "loading" && <p className="market-news-status" role="status">Loading recent market headlines…</p>}
      {status === "error" && (
        <div className="market-news-error" role="alert">
          <p>News is temporarily unavailable: {error}</p>
          <button type="button" onClick={() => setRetry((current) => current + 1)}>Try again</button>
        </div>
      )}
      {status === "loaded" && (visibleArticles.length ? (
        <div className="market-news-list">
          {visibleArticles.map((article) => (
            <article className="market-news-card" key={article.url}>
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                <h3>{article.title}</h3>
              </a>
              <p>{article.publisher}{article.publishedAt ? ` · ${new Date(article.publishedAt).toLocaleString()}` : ""}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="market-news-status">
          {articles.length
            ? "No headlines from this publisher were found in the current results."
            : "No matching headlines from the selected publishers were found in the past 24 hours."}
        </p>
      ))}
      <p className="news-source">News index: <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener noreferrer">GDELT DOC 2.0</a></p>
    </section>
  );
}
