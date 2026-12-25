# Market Ledger

Market Ledger is a free, mobile-friendly market directory and charting site. It uses a country → category → instrument navigation, global ticker search, and a watchlist saved in the current browser.

## Run locally

1. Install Node.js 20 or newer.
2. Clone this repository and open its folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite.

Run `npm test` for the catalog and market-indicator tests, or `npm run build` to make a production build.

## Stage 1: navigation and search

The initial instrument catalog is maintained in `src/catalog.js`. Add countries, categories, or instruments there. The catalog contains identifiers only; it does not provide or invent prices. Watchlists and the theme preference are stored locally in the visitor's browser.

## Stage 2: Binance crypto charts

Crypto candles and the kline stream use Binance's public Spot market-data endpoints. No API key or account is needed for this public feed. Charts show the Binance source, last update, quote currency, and whether the exchange stream or 60-second REST polling is active. Network and provider delays can vary.

Quote pairs are selected in `src/catalog.js`. The four listed crypto instruments use JPY pairs for Japan when those Binance Spot pairs are available. Binance does not currently provide BTCINR in its public Spot symbol list, and its BTCGBP pair is not trading, so India and UK crypto charts retain the actual USDT quote; the site does not silently convert prices to a local currency.

The chart uses [TradingView Lightweight Charts™](https://github.com/tradingview/lightweight-charts), with its attribution logo and link displayed in the chart.

## Data for other markets

Shares, indices, forex, and metals are listed for navigation but do not show prices yet. Before enabling them, compare the providers' current free limits, country coverage, market delays, and display/redistribution terms. If a selected provider requires an API key, keep it in a serverless proxy secret (for example, a Cloudflare Worker secret), never in browser code or this repository. The proxy should enforce caching and per-client rate limits.

## GitHub Pages deployment

The `Deploy to GitHub Pages` workflow builds the Vite app and publishes `dist/` when the configured branch is updated. Public crypto market data does not require secrets. Adding a keyed provider will require deploying the proxy separately and configuring its secret in that host.
