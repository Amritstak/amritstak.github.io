import { useMemo, useState } from "react";
import { financeMarkets, financeResourceCategories, financeResources } from "./financeResources.js";

export default function FinanceResources() {
  const [market, setMarket] = useState("ALL");
  const [category, setCategory] = useState("All topics");
  const [query, setQuery] = useState("");

  const visibleResources = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return financeResources.filter((resource) => {
      const matchesMarket = market === "ALL" || resource.market === market || resource.market === "Global";
      const matchesCategory = category === "All topics" || resource.category === category;
      const matchesSearch = !search ||
        `${resource.name} ${resource.agency} ${resource.description} ${resource.category}`
          .toLocaleLowerCase()
          .includes(search);
      return matchesMarket && matchesCategory && matchesSearch;
    });
  }, [market, category, query]);

  return (
    <section className="finance-directory">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PRIMARY SOURCES · ACCESS TERMS VARY</p>
          <h2>Finance laws and public data</h2>
        </div>
        <span className="instrument-count">{visibleResources.length} sources</span>
      </div>
      <p className="finance-directory-intro">
        Browse official regulators, legislation, company filings, market statistics, and economic datasets for four markets and global sources. This is a source directory—not legal or investment advice—and it links out rather than copying third-party content.
      </p>
      <div className="finance-directory-warning">
        Public access does not automatically permit republication. Check each source’s current terms, dates, and jurisdiction before relying on or reusing its information.
      </div>
      <div className="finance-directory-filters">
        <label>
          Market
          <select value={market} onChange={(event) => setMarket(event.target.value)}>
            {financeMarkets.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label>
          Topic
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option>All topics</option>
            {financeResourceCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="finance-resource-search">
          Search sources
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Regulator, law, dataset…"
          />
        </label>
      </div>
      <div className="finance-resource-grid">
        {visibleResources.map((resource) => (
          <article className="finance-resource-card" key={resource.id}>
            <div className="finance-resource-meta">
              <span>{resource.market === "GB" ? "UK" : resource.market === "US" ? "USA" : resource.market}</span>
              <span>{resource.category}</span>
            </div>
            <p className="finance-resource-agency">{resource.agency}</p>
            <h3>{resource.name}</h3>
            <p className="finance-resource-description">{resource.description}</p>
            <p className="finance-resource-access">{resource.access}</p>
            <a href={resource.url} target="_blank" rel="noreferrer">
              Open official source ↗
            </a>
          </article>
        ))}
        {!visibleResources.length && (
          <div className="empty-state finance-resource-empty">
            <h3>No sources match those filters.</h3>
            <p>Try another market, topic, or search term.</p>
          </div>
        )}
      </div>
      <p className="finance-directory-footnote">
        Coverage is curated, not exhaustive. Some APIs require registration, credentials, or exchange permissions; this site does not fetch or republish those datasets unless access and display terms are verified.
      </p>
    </section>
  );
}
