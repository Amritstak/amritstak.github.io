const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

const countries = [
  "World", "India", "USA", "Australia", "UK", "China", "Japan", "Europe",
  "Middle East", "Canada", "Germany", "France", "Singapore", "South Korea",
  "Brazil", "South Africa", "UAE", "Russia", "Mexico", "Indonesia"
];

const sampleStories = [
  {
    id: "s1", featured: true,
    headline: "Global markets weigh inflation data as policy outlook shifts",
    summary: "Investors are reassessing the path for interest rates after fresh inflation signals. Shares moved as traders weighed growth, earnings and central-bank policy.",
    source: "Sample Wire", time: "12 min ago", country: "World",
    category: "Economy and Policy", url: "#"
  },
  {
    id: "s2",
    headline: "Technology shares lead a cautious advance on Wall Street",
    summary: "A mixed session put chipmakers and software firms in focus while expectations for earnings kept broader gains limited.",
    source: "Sample Markets", time: "28 min ago", country: "USA",
    category: "Stock Market", url: "#"
  },
  {
    id: "s3",
    headline: "Oil slips as supply signals offset demand hopes",
    summary: "Energy prices eased after traders weighed supply forecasts against signs of stronger activity in major economies.",
    source: "Sample Commodities", time: "43 min ago", country: "World",
    category: "Commodities and Oil", url: "#"
  },
  {
    id: "s4",
    headline: "India's startup funding rebounds across consumer technology",
    summary: "Early-stage investors increased activity in retail technology and financial services as deal flow improved.",
    source: "Sample Business", time: "55 min ago", country: "India",
    category: "Startups", url: "#"
  },
  {
    id: "s5",
    headline: "European banks gain as credit outlook improves",
    summary: "Banking shares rose after analysts pointed to steadier loan demand and improved credit quality.",
    source: "Sample Europe", time: "1 hr ago", country: "Europe",
    category: "Banking", url: "#"
  },
  {
    id: "s6",
    headline: "Gold holds near a record as rate expectations fluctuate",
    summary: "Bullion attracted defensive demand while a changing currency and interest-rate outlook kept trading volatile.",
    source: "Sample Metals", time: "1 hr ago", country: "World",
    category: "Metals", url: "#"
  },
  {
    id: "s7",
    headline: "Currency traders watch central-bank decisions in Asia",
    summary: "The dollar and regional currencies moved in narrow ranges ahead of economic reports and policy meetings.",
    source: "Sample FX", time: "2 hrs ago", country: "Japan",
    category: "Currencies", url: "#"
  },
  {
    id: "s8",
    headline: "IPO pipeline strengthens for listed infrastructure firms",
    summary: "Several companies are preparing listings as public-market demand improves for cash-generating businesses.",
    source: "Sample IPO Desk", time: "2 hrs ago", country: "UK",
    category: "IPOs", url: "#"
  },
  {
    id: "s9",
    headline: "Bitcoin stays volatile after institutional inflows",
    summary: "Digital assets traded sharply as investors balanced fresh fund flows with macroeconomic uncertainty.",
    source: "Sample Crypto", time: "3 hrs ago", country: "USA",
    category: "Crypto", url: "#"
  }
];

const sampleTicker = [
  { name: "S&P 500", value: "5,842.30", change: 0.42 },
  { name: "NASDAQ", value: "18,712.80", change: 0.68 },
  { name: "NIFTY 50", value: "24,336.45", change: -0.21 },
  { name: "FTSE 100", value: "8,185.20", change: 0.31 },
  { name: "Gold", value: "$2,672.10", change: -0.18 },
  { name: "Silver", value: "$31.24", change: 0.46 },
  { name: "Brent Oil", value: "$74.12", change: -0.72 },
  { name: "Bitcoin", value: "$96,840", change: 1.24 }
];

const sampleMovers = [
  { name: "NVIDIA", symbol: "NVDA", price: "$142.62", change: 3.82 },
  { name: "Broadcom", symbol: "AVGO", price: "$228.61", change: 2.91 },
  { name: "Reliance Industries", symbol: "RELIANCE", price: "₹1,298", change: 2.44 },
  { name: "Palantir", symbol: "PLTR", price: "$79.06", change: 2.12 }
];

const sampleLosers = [
  { name: "Tesla", symbol: "TSLA", price: "$352.56", change: -2.74 },
  { name: "Boeing", symbol: "BA", price: "$177.20", change: -2.31 },
  { name: "Adani Enterprises", symbol: "ADANI", price: "₹2,384", change: -1.94 },
  { name: "Novo Nordisk", symbol: "NVO", price: "$86.42", change: -1.58 }
];

const state = {
  country: "World",
  category: "All",
  query: "",
  bookmarks: new Set(JSON.parse(localStorage.getItem("market-ledger-bookmarks") || "[]")),
  bookmarkOnly: false,
  isSample: true
};

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value ?? "";
  return div.innerHTML;
}

function renderTicker(items) {
  const doubled = [...items, ...items];
  document.getElementById("tickerTrack").innerHTML = doubled.map(item => `
    <div class="ticker-item">
      <strong>${escapeHtml(item.name)}</strong>
      <span>${escapeHtml(item.value)}</span>
      <span class="change ${item.change >= 0 ? "up" : "down"}">
        ${item.change >= 0 ? "▲" : "▼"} ${Math.abs(item.change).toFixed(2)}%
      </span>
    </div>
  `).join("");
}

function renderMovers(targetId, items) {
  document.getElementById(targetId).innerHTML = items.map(item => `
    <div class="mover-row">
      <div><strong>${escapeHtml(item.name)}</strong><br><span>${escapeHtml(item.symbol)}</span></div>
      <span>${escapeHtml(item.price)}</span>
      <span class="change ${item.change >= 0 ? "up" : "down"}">${item.change >= 0 ? "+" : ""}${item.change.toFixed(2)}%</span>
    </div>
  `).join("");
}

function filteredStories() {
  const query = state.query.trim().toLowerCase();
  return (window.marketLedgerStories || sampleStories).filter(story => {
    const countryMatch = state.country === "World" ||
      state.country === "All" ||
      story.country === state.country ||
      story.country === "World";
    const categoryMatch = state.category === "All" || story.category === state.category;
    const queryMatch = !query ||
      `${story.headline} ${story.summary} ${story.source} ${story.country} ${story.category}`.toLowerCase().includes(query);
    const bookmarkMatch = !state.bookmarkOnly || state.bookmarks.has(story.id);
    return countryMatch && categoryMatch && queryMatch && bookmarkMatch;
  });
}

function storyCard(story, featured = false) {
  const saved = state.bookmarks.has(story.id);
  return `
    <article class="story-card ${featured ? "featured" : ""}">
      <button class="bookmark-button ${saved ? "saved" : ""}" data-bookmark="${story.id}" aria-label="${saved ? "Remove bookmark" : "Bookmark story"}">
        ${saved ? "★" : "☆"}
      </button>
      <div class="story-card-inner">
        <h3><a href="${escapeHtml(story.url)}">${escapeHtml(story.headline)}</a></h3>
        <p class="story-card-summary">${escapeHtml(story.summary)}</p>
        <div class="story-meta">
          <span>${escapeHtml(story.source)}</span>
          <span>${escapeHtml(story.time)}</span>
          <span>${escapeHtml(story.country)}</span>
          <span class="category">${escapeHtml(story.category)}</span>
        </div>
      </div>
    </article>
  `;
}

function renderNews() {
  const stories = filteredStories();
  const leadGrid = document.getElementById("leadGrid");
  const newsGrid = document.getElementById("newsGrid");

  document.getElementById("editionTitle").textContent =
    state.country === "World" ? "Global markets" : `${state.country} markets`;
  document.getElementById("storyCount").textContent = `${stories.length} stories`;

  if (!stories.length) {
    leadGrid.innerHTML = "";
    newsGrid.innerHTML = `<div class="empty-state">No stories match these filters.</div>`;
    return;
  }

  leadGrid.innerHTML = `
    ${storyCard(stories[0], true)}
    <div class="lead-side">${stories.slice(1, 3).map(story => storyCard(story)).join("")}</div>
  `;

  newsGrid.innerHTML = stories.slice(3).map(story => storyCard(story)).join("") ||
    `<div class="empty-state">More stories are updating every 10 minutes.</div>`;
}

function renderAiBrief() {
  const cards = [
    {
      signal: "Balanced view",
      title: "Why markets may move",
      text: "Interest rates, inflation, company earnings and currency moves can affect investor confidence and share prices."
    },
    {
      signal: "Near-term perception",
      title: "Next 24 hours to 1 week",
      text: "Watch economic releases, central-bank language and earnings updates. Short-term moves may remain volatile."
    },
    {
      signal: "Trend horizons",
      title: "1 day, 1 week, 1 month, 1 year and 5 years",
      text: "Compare the total change in shares and indices over each period. Short periods can move quickly; longer periods reflect earnings, growth and policy."
    },
    {
      signal: "Longer-term view",
      title: "1 month to 5 years",
      text: "Growth, profits, inflation and policy changes may matter more over longer periods than one-day headlines."
    }
  ];
  document.getElementById("aiBrief").innerHTML = cards.map(card => `
    <article class="ai-card">
      <span class="signal">${escapeHtml(card.signal)}</span>
      <h3>${escapeHtml(card.title)}</h3>
      <p>${escapeHtml(card.text)}</p>
    </article>
  `).join("");
}

function setLastUpdated() {
  const label = state.isSample ? "SAMPLE · " : "LIVE · ";
  document.getElementById("lastUpdated").textContent =
    `${label}Updated ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

async function refreshData() {
  let news = sampleStories;
  let ticker = sampleTicker;
  let gainers = sampleMovers;
  let losers = sampleLosers;
  state.isSample = true;

  try {
    const [newsResponse, marketResponse] = await Promise.all([
      fetch(`/api/news?country=${encodeURIComponent(state.country)}&category=${encodeURIComponent(state.category)}`),
      fetch("/api/markets")
    ]);

    if (newsResponse.ok) {
      const liveNews = await newsResponse.json();
      if (liveNews?.isSample === false && Array.isArray(liveNews.data) && liveNews.data.length) {
        news = liveNews.data;
        state.isSample = false;
      }
    }
    if (marketResponse.ok) {
      const liveMarkets = await marketResponse.json();
      if (liveMarkets?.isSample === false) {
        ticker = liveMarkets.ticker?.length ? liveMarkets.ticker : ticker;
        gainers = liveMarkets.gainers?.length ? liveMarkets.gainers : gainers;
        losers = liveMarkets.losers?.length ? liveMarkets.losers : losers;
        state.isSample = false;
      }
    }
  } catch (_) {
    // The local and no-key experiences intentionally use visible sample data.
  }

  window.marketLedgerStories = news;
  renderTicker(ticker);
  renderMovers("topGainers", gainers);
  renderMovers("topLosers", losers);
  renderNews();
  setLastUpdated();
}

function populateCountries() {
  const countryFilter = document.getElementById("countryFilter");
  const countryList = document.getElementById("countryList");
  countryFilter.insertAdjacentHTML("beforeend",
    countries.filter(country => country !== "World").map(country => `<option>${country}</option>`).join(""));
  countryList.innerHTML = countries.map(country =>
    `<button data-country-option="${country}">${country}</button>`).join("");
}

document.getElementById("searchInput").addEventListener("input", event => {
  state.query = event.target.value;
  renderNews();
});

document.getElementById("categoryFilter").addEventListener("change", event => {
  state.category = event.target.value;
  renderNews();
});

document.getElementById("countryFilter").addEventListener("change", event => {
  state.country = event.target.value;
  document.querySelectorAll(".nav-link[data-country]").forEach(link =>
    link.classList.toggle("active", link.dataset.country === state.country));
  renderNews();
});

document.querySelectorAll(".nav-link[data-country]").forEach(link => {
  link.addEventListener("click", () => {
    state.country = link.dataset.country;
    document.getElementById("countryFilter").value =
      state.country === "World" ? "All" : state.country;
    document.querySelectorAll(".nav-link[data-country]").forEach(item =>
      item.classList.toggle("active", item === link));
    document.getElementById("navBar").classList.remove("open");
    renderNews();
  });
});

document.getElementById("menuButton").addEventListener("click", event => {
  const open = document.getElementById("navBar").classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
});

const dialog = document.getElementById("countryDialog");
document.getElementById("moreCountries").addEventListener("click", () => dialog.showModal());
document.getElementById("closeDialog").addEventListener("click", () => dialog.close());
document.getElementById("countrySearch").addEventListener("input", event => {
  const query = event.target.value.toLowerCase();
  document.querySelectorAll("[data-country-option]").forEach(button => {
    button.hidden = !button.textContent.toLowerCase().includes(query);
  });
});

document.getElementById("countryList").addEventListener("click", event => {
  const button = event.target.closest("[data-country-option]");
  if (!button) return;
  state.country = button.dataset.countryOption;
  document.getElementById("countryFilter").value =
    state.country === "World" ? "All" : state.country;
  dialog.close();
  renderNews();
});

document.getElementById("bookmarkView").addEventListener("click", () => {
  state.bookmarkOnly = !state.bookmarkOnly;
  document.getElementById("bookmarkView").classList.toggle("saved", state.bookmarkOnly);
  renderNews();
});

document.addEventListener("click", event => {
  const button = event.target.closest("[data-bookmark]");
  if (!button) return;
  const id = button.dataset.bookmark;
  if (state.bookmarks.has(id)) state.bookmarks.delete(id);
  else state.bookmarks.add(id);
  localStorage.setItem("market-ledger-bookmarks", JSON.stringify([...state.bookmarks]));
  renderNews();
});

document.getElementById("refreshButton").addEventListener("click", refreshData);

populateCountries();
renderAiBrief();
refreshData();
setInterval(refreshData, REFRESH_INTERVAL_MS);
