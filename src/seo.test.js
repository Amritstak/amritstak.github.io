import test from "node:test";
import assert from "node:assert/strict";
import {
  createPageMetadata,
  getStockIdFromPath,
  renderStockPage,
  siteUrl,
  stockPagePath,
} from "./seo.js";

test("homepage metadata describes the directory without ticker-specific structured data", () => {
  const metadata = createPageMetadata(null);
  assert.match(metadata.title, /TradeX/);
  assert.match(metadata.description, /global markets/i);
  assert.equal(metadata.url, siteUrl);
  assert.equal(metadata.structuredData, null);
});

test("stock metadata includes ticker-specific Open Graph copy and structured data", () => {
  const metadata = createPageMetadata({
    id: "aapl",
    name: "Apple",
    symbol: "AAPL",
    exchange: "NASDAQ",
    category: "Shares",
  });
  const url = `${siteUrl}stocks/aapl/`;
  assert.equal(stockPagePath({ id: "aapl", category: "Shares" }), "/stocks/aapl/");
  assert.match(metadata.title, /Apple \(AAPL\)/);
  assert.match(metadata.description, /NASDAQ listing.*Apple \(AAPL\)/);
  assert.equal(metadata.structuredData["@type"], "FinancialProduct");
  assert.equal(metadata.structuredData.tickerSymbol, "NASDAQ:AAPL");
  assert.equal(metadata.url, url);
  assert.equal(metadata.structuredData.url, url);
});

test("non-share ticker metadata does not claim a stock financial product", () => {
  const metadata = createPageMetadata({
    id: "btc",
    name: "Bitcoin",
    symbol: "BTCUSDT",
    category: "Crypto",
  });
  assert.match(metadata.title, /Bitcoin \(BTCUSDT\)/);
  assert.equal(stockPagePath({ id: "btc", category: "Crypto" }), "/");
  assert.equal(metadata.structuredData, null);
});

test("stock paths resolve to known URL slugs and reject malformed paths", () => {
  assert.equal(getStockIdFromPath("/stocks/aapl/"), "aapl");
  assert.equal(getStockIdFromPath("/stocks/aapl"), "aapl");
  assert.equal(getStockIdFromPath("/stocks/%ZZ/"), null);
  assert.equal(getStockIdFromPath("/"), null);
  assert.equal(getStockIdFromPath("/stocks/aapl/news/"), null);
});

test("static stock HTML contains crawler-visible metadata and structured data", () => {
  const template = `<!doctype html><html><head>
    <meta name="description" content="Home description." />
    <meta property="og:title" content="Home title." />
    <meta property="og:description" content="Home description." />
    <meta property="og:url" content="${siteUrl}" />
    <meta name="twitter:title" content="Home title." />
    <meta name="twitter:description" content="Home description." />
    <link rel="canonical" href="${siteUrl}" />
    <title>Home title.</title>
  </head><body></body></html>`;
  const metadata = createPageMetadata({
    id: "aapl",
    name: "Apple",
    symbol: "AAPL",
    exchange: "NASDAQ",
    category: "Shares",
  });
  const html = renderStockPage(template, metadata);
  assert.match(html, /<title>Apple \(AAPL\) \| TradeX<\/title>/);
  assert.match(html, /property="og:title" content="Apple \(AAPL\) \| TradeX"/);
  assert.match(html, /property="og:url" content="https:\/\/amritstak\.github\.io\/stocks\/aapl\/"/);
  assert.match(html, /name="twitter:title" content="Apple \(AAPL\) \| TradeX"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/amritstak\.github\.io\/stocks\/aapl\/"/);
  assert.match(html, /"@type":"FinancialProduct"/);
});
