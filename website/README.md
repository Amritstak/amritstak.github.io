# Market Ledger

Market Ledger is a responsive financial news and market-perception website with a newspaper-style layout.

## Start locally

1. Install Node.js 20 or newer.
2. Open this project in a terminal.
3. Run `npx serve .`
4. Open `http://localhost:3000`.

No build step is required.

## Data behaviour

The included page starts with clearly marked `SAMPLE` news and market values. It refreshes the interface every 10 minutes.

Never put API keys in `app.js`, `index.html`, or `styles.css`. Browser code is visible to everyone.

## Suggested free data sources

| Use | API or feed | Free tier | API key |
|---|---|---|---|
| Financial news | [NewsAPI](https://newsapi.org/) | Developer plan is normally limited and unsuitable for public production | Yes |
| Financial news | [GNews](https://gnews.io/) | Limited monthly requests | Yes |
| Official RSS | Reuters, BBC, central banks and market-regulator feeds | Usually free, subject to publisher terms | Usually no |
| US market data | [Alpha Vantage](https://www.alphavantage.co/) | Limited demo/free requests | Yes |
| Global market data | [Finnhub](https://finnhub.io/) | Limited free API access | Yes |
| Crypto data | [CoinGecko](https://www.coingecko.com/en/api) | Public free tier with rate limits | Optional for basic endpoints |

Plans and limits can change. Confirm current limits on each provider's pricing page before launch.

## Where server keys belong

Create a serverless project on Vercel or Netlify. Keep keys in environment variables:

- `NEWSAPI_KEY`
- `ALPHA_VANTAGE_KEY`
- `FINNHUB_KEY`
- `COINGECKO_KEY` (if required)

Never add them to files or commit them to GitHub.

## Recommended server endpoints

Add server code that exposes these browser-safe endpoints:

- `GET /api/news?country=USA&category=Stock%20Market`
- `GET /api/markets`

The browser should call only these endpoints. The server must fetch provider APIs, normalize the result, cache it for 10 minutes, and return it to the frontend.

## GitHub deployment

1. Create a public or private repository on GitHub.
2. Upload these files.
3. Enable GitHub Pages or deploy on Vercel/Netlify.
4. Add provider keys to the host's secret/environment settings.

## AI perception

The AI section must not claim guaranteed predictions. Production implementation should use:

- Explicit "up", "down", or "uncertain" outcomes
- Confidence ranges
- Reasons for each view
- Time horizons: 1 day, 1 week, 1 month, 1 year and 5 years
- A clear educational/advice disclaimer
