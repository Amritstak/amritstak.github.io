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

## Data for other markets

Shares, indices, forex, and metals are listed for navigation but do not show prices. The chosen route is free-only: no keyed stock/forex/metal provider or API proxy is configured. Add a provider only after confirming its current free limits, country coverage, delays, and public-display/redistribution terms. If a future source requires an API key, keep it in a serverless proxy secret (for example, a Cloudflare Worker secret), never in browser code or this repository; the proxy should enforce caching and per-client rate limits.

## GitHub Pages deployment

The `Deploy to GitHub Pages` workflow builds the Vite app and publishes `dist/` when the configured branch is updated. Public crypto market data does not require secrets. Adding a keyed provider will require deploying the proxy separately and configuring its secret in that host.
