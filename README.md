# Market Ledger

Market Ledger is a free, mobile-friendly market directory and charting site. It uses a country → category → instrument navigation, global ticker search, and a watchlist saved in the current browser.

The GitHub Pages site is published at https://amritstak.github.io/ from the `amritstak.github.io` repository.

## Run locally

1. Install Node.js 20 or newer.
2. Clone this repository and open its folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite.

Run `npm test` for the catalog and market-indicator tests, or `npm run build` to make a production build.

## Stage 1: navigation and search

The initial instrument catalog is maintained in `src/catalog.js`. Add countries, categories, or instruments there. The catalog contains identifiers only; it does not provide or invent prices. Watchlists, theme, and beginner-mode preferences are stored locally in the visitor's browser.

## Stage 2: Binance crypto charts

Crypto candles and the kline stream use Binance's public Spot market-data endpoints. No API key or account is needed for this public feed. Charts show the Binance source, last update, quote currency, and whether the exchange stream or 60-second REST polling is active. Network and provider delays can vary.

Quote pairs are selected in `src/catalog.js`. The four listed crypto instruments use JPY pairs for Japan when those Binance Spot pairs are available. Binance does not currently provide BTCINR in its public Spot symbol list, and its BTCGBP pair is not trading, so India and UK crypto charts retain the actual USDT quote; the site does not silently convert prices to a local currency.

The chart uses [TradingView Lightweight Charts™](https://github.com/tradingview/lightweight-charts), with its attribution logo and link displayed in the chart.

## Free market insights

The country snapshot uses Binance's public 24-hour ticker for the four listed crypto assets and quotes only in pairs the exchange actually supports. It is not a complete national-market ranking. Stock gainers, losers, and sector heatmaps remain unavailable because no free stock feed with confirmed public-display rights has been selected.

When a listed crypto asset moves by at least 5% over 24 hours, the site can look for recent matching headlines through GDELT DOC 2.0. Headlines are presented as time-adjacent context, not as an explanation or cause of a move. The page caches news results in memory for 15 minutes and spaces requests by at least five seconds; GDELT may still throttle or return no stories.

The editable, source-linked supply-chain starter data is in `src/supplyChain.json`. Each row includes a material, relationship, catalog instrument, short description, and source URL. Verify the linked source before adding or changing a relationship.

## Financial laws and public data directory

The **Finance laws & data** section provides a searchable directory of primary sources for India, the USA, the UK, Japan, and global finance: regulator rules and investor-protection pages, company filing portals, market statistics, and macroeconomic datasets. The source list is maintained in `src/financeResources.js`; each entry names its issuing authority and notes access or reuse limits when known.

The directory links to official websites; it does not mirror their content or provide legal advice. Public access does not itself grant redistribution rights. Verify the current text, effective date, jurisdiction, and reuse terms at the source before relying on or republishing information. The directory is curated rather than exhaustive.

## Free company fundamentals

For eleven mapped SEC-reporting public companies, the site can show reported balance-sheet data (assets, liabilities, equity, cash, and current assets/liabilities), reported-period income and cash-flow figures where available, shares outstanding, and derived net assets and book value per share. Net assets are assets minus liabilities; book value per share is reported shareholders' equity divided by reported common shares outstanding. Filing periods are displayed separately. These accounting figures are not a current market quote, market capitalization, or estimate of fair value.

The source is SEC EDGAR Company Facts. The SEC requires automated requests to identify a real contact, so the site uses a small Cloudflare Worker; direct browser requests are not made. The Worker source is `worker/sec-proxy.js`, has a fixed issuer allowlist, best-effort per-IP request throttling, and a six-hour edge cache. It needs no API key.

To connect it using Cloudflare's free Workers plan:

1. In the Cloudflare dashboard, open **Workers & Pages**, create a Worker, replace its starter code with the contents of `worker/sec-proxy.js`, and deploy it.
2. In the Worker settings, add `SEC_CONTACT_EMAIL` as a secret using an email address you monitor. The Worker sends it to SEC in its identifying User-Agent; do not put it in this repository or the browser.
3. In this GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and add `SEC_PROXY_URL` with the deployed Worker's base HTTPS URL (for example, `https://your-worker.your-subdomain.workers.dev`).
4. Run the **Deploy to GitHub Pages** workflow again. Until both settings are in place, the company page explicitly reports that SEC data is not connected.

The SEC mapping is limited to selected issuers with SEC filings. Other country filings and all live stock quotes remain unavailable unless a source is verified and configured.

## Public company sources across four markets

Company detail pages link to issuer websites and available primary filing sources for the public companies in the editable site catalog. These are outbound links, not scraped or republished content. Current catalog coverage is not a complete directory of all listed companies in India, the USA, the UK, or Japan.

The available sources are not interchangeable APIs: the U.S. SEC provides machine-readable Company Facts for the mapped issuers; the UK Companies House API requires an authenticated API key; Japan's EDINET has a public disclosure portal; and Indian exchange quotes are not imported without verified public-display terms. Source links can still be opened directly from each company page. Adding data from other countries requires verifying each provider's access, update cadence, and display rights first.

## Stock-quote licensing review

Provider terms checked 26 December 2026. No quote provider is connected or selected.

- **Twelve Data:** Basic is free (8 credits/minute, 800/day) but licensed for internal, non-display use. Its business Venture plan starts at $149/month or $124/month on annual billing and lists external display, real-time US/EU data, delayed Australia, global end-of-day equities, commodities, and fundamentals. Exchange licensing still applies; commercial use outside the US needs additional approval, and redistribution requires a separate agreement. See [individual pricing](https://twelvedata.com/pricing), [business pricing](https://twelvedata.com/pricing-business), and [exchange coverage](https://twelvedata.com/exchanges?level=venture).
- **Alpha Vantage:** The free key is 25 requests/day; unlimited requests are offered for verified open-source or educational projects. That request allowance does not establish public-display rights. Real-time and 15-minute delayed US quotes are premium; commercial onboarding is by contacting the provider, and public quote pricing is not listed. See [API limits](https://www.alphavantage.co/support/#api-key) and [US market-data policy](https://www.alphavantage.co/realtime_data_policy/).
- **Finnhub:** Its terms prohibit redistribution or sharing data or derived results without written approval and limit listed plans to personal use unless explicitly stated otherwise. Current public pricing and free limits could not be verified from its script-rendered pricing page. See [terms](https://finnhub.io/terms-of-service) and [pricing](https://finnhub.io/pricing).

Shares, indices, forex, and metals are listed for navigation but do not show market prices. Do not connect a free-tier quote feed to the public site unless its display and redistribution rights are confirmed. Any future keyed source must run through a serverless proxy; keep keys in that host's secret store, never in browser code or this repository.

## GitHub Pages deployment

The `Deploy to GitHub Pages` workflow builds the Vite app and publishes `dist/` when the configured branch is updated. Public crypto market data does not require secrets. To enable SEC fundamentals, configure the Worker and the repository Actions variable described above; no credentials are bundled into the site.
