export default function NewsContextWidget({ moveNews, selectedDayMove }) {
  return (
    <section className="context-panel" aria-live="polite">
      <div className="context-heading">
        <div>
          <p className="eyebrow">NEWS CONTEXT · NOT CAUSATION</p>
          <h3>Why did it move?</h3>
        </div>
        <span>{Number.isFinite(selectedDayMove) ? `24h ${selectedDayMove > 0 ? "+" : ""}${selectedDayMove.toFixed(2)}%` : "24h move unavailable"}</span>
      </div>
      <p className="context-disclaimer">When the 24-hour change reaches ±5%, this shows recent news mentioning the asset. Timing and coverage are context only; they do not establish why the price changed.</p>
      {moveNews.status === "below-threshold" && <p className="context-status">No ±5% move detected in the latest Binance 24-hour data; no news search was needed.</p>}
      {moveNews.status === "unavailable" && <p className="context-status">Waiting for Binance 24-hour data; news context is unavailable for now.</p>}
      {moveNews.status === "loading" && <p className="context-status">Searching recent coverage…</p>}
      {moveNews.status === "error" && <p className="context-status">News search unavailable: {moveNews.error}</p>}
      {moveNews.status === "loaded" && (moveNews.articles.length ? (
        <ul className="news-list">
          {moveNews.articles.map((article) => (
            <li key={article.url}>
              <a href={article.url} target="_blank" rel="noreferrer">{article.title}</a>
              <span>{article.domain}{article.publishedAt ? ` · ${new Date(article.publishedAt).toLocaleString()}` : ""}</span>
            </li>
          ))}
        </ul>
      ) : <p className="context-status">No matching stories were returned for the past day.</p>)}
      <p className="news-source">News index: <a href="https://www.gdeltproject.org/" target="_blank" rel="noreferrer">GDELT DOC 2.0</a> · recent news matches can be incomplete or delayed.</p>
    </section>
  );
}
