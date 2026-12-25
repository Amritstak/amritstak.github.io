import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const regions = ["World", "India", "USA", "Australia", "UK", "Europe", "Japan", "China"];
const topics = ["Markets", "Stocks", "Economy", "Crypto", "Commodities", "Currencies"];

function sentimentLabel(score) {
  if (score >= 0.15) return "Bullish";
  if (score <= -0.15) return "Bearish";
  return "Neutral";
}

function App() {
  const [region, setRegion] = useState("World");
  const [topic, setTopic] = useState("Markets");
  const [query, setQuery] = useState("");
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState(null);
  const [error, setError] = useState("");

  async function loadNews() {
    setLoading(true);
    setError("");
    try {
      const query = [topic, region === "World" ? "global markets" : `${region} markets`].join(" ");
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
      const response = await fetch(
        `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}&count=30`
      );
      if (!response.ok) throw new Error("News service unavailable");
      const payload = await response.json();
      if (payload.status !== "ok") throw new Error("News feed unavailable");
      const items = (payload.items || []).map((item, index) => ({
        id: item.guid || item.link || `story-${index}`,
        title: item.title || "Untitled",
        summary: item.description
          ? item.description.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim()
          : item.title,
        source: item.author || "Google News",
        publishedAt: item.pubDate || new Date().toISOString(),
        url: item.link || "#",
        sentiment: scoreText(`${item.title} ${item.description || ""}`)
      }));
      setStories(items);
      setUpdated(new Date());
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNews();
    const timer = setInterval(loadNews, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [region, topic]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return stories;
    return stories.filter((story) =>
      `${story.title} ${story.source}`.toLowerCase().includes(needle));
  }, [stories, query]);

  const overall = stories.length
    ? stories.reduce((sum, story) => sum + story.sentiment, 0) / stories.length
    : 0;

  return (
    <main>
      <header className="masthead">
        <div className="brand"><span>ML</span><strong>MARKET LEDGER</strong></div>
        <div className="live"><i /> Live news</div>
      </header>

      <section className="controls">
        <label>
          <span>Region</span>
          <select value={region} onChange={(event) => setRegion(event.target.value)}>
            {regions.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Topic</span>
          <select value={topic} onChange={(event) => setTopic(event.target.value)}>
            {topics.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="search">
          <span>Search</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Company or headline" />
        </label>
      </section>

      <section className="summary">
        <div>
          <p>MARKET SENTIMENT</p>
          <h1>{sentimentLabel(overall)}</h1>
        </div>
        <div className="score">
          <strong>{overall >= 0 ? "+" : ""}{overall.toFixed(2)}</strong>
          <span>Average story score</span>
        </div>
        <div className="updated">
          {updated ? `Updated ${updated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Loading"}
        </div>
      </section>

      {error && <div className="notice">{error}</div>}
      {loading && <div className="notice">Refreshing financial news…</div>}

      <section className="news-grid">
        {filtered.map((story) => (
          <article className="story" key={story.id}>
            <div className={`sentiment ${story.sentiment >= 0.15 ? "positive" : story.sentiment <= -0.15 ? "negative" : "neutral"}`}>
              {sentimentLabel(story.sentiment)}
            </div>
            <h2><a href={story.url} target="_blank" rel="noreferrer">{story.title}</a></h2>
            <p>{story.summary}</p>
            <footer>
              <span>{story.source}</span>
              <time>{new Date(story.publishedAt).toLocaleString()}</time>
            </footer>
          </article>
        ))}
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
