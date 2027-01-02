import test from "node:test";
import assert from "node:assert/strict";
import { categories, countries, getInstruments, getMarketPair, instruments, searchInstruments } from "./catalog.js";
import supplyChain from "./supplyChain.json" with { type: "json" };
import { supportedCompanies } from "../worker/sec-proxy.js";

test("the starting markets and requested categories are configured", () => {
  assert.deepEqual(countries.map((country) => country.name), ["India", "USA", "UK", "Japan"]);
  assert.deepEqual(categories, [
    "Shares",
    "Crypto",
    "Digital Wallets & Fintech",
    "Mining Companies",
    "Metals & Minerals",
    "Precious Metals",
    "Forex",
    "Indices",
  ]);
});

test("global crypto and forex instruments appear under every country", () => {
  for (const country of countries) {
    assert.ok(getInstruments(country.id, "Crypto").some((instrument) => instrument.id === "btc"));
    assert.ok(getInstruments(country.id, "Crypto").some((instrument) => instrument.id === "usdt"));
    assert.ok(getInstruments(country.id, "Forex").some((instrument) => instrument.id === "eurusd"));
    assert.deepEqual(
      getInstruments(country.id, "Precious Metals").map((instrument) => instrument.id),
      ["gold", "silver"],
    );
  }
});

test("local shares stay in their market and category", () => {
  assert.ok(getInstruments("IN", "Shares").some((instrument) => instrument.id === "reliance"));
  assert.equal(getInstruments("US", "Shares").some((instrument) => instrument.id === "reliance"), false);
});

test("global search finds company names and tickers across country filters", () => {
  assert.ok(searchInstruments("nvidia").some((instrument) => instrument.id === "nvda"));
  assert.ok(searchInstruments("7203").some((instrument) => instrument.id === "7203"));
  assert.deepEqual(searchInstruments("  "), []);
});

test("crypto uses a verified local quote pair where Binance supports it", () => {
  const bitcoin = getInstruments("IN", "Crypto").find((instrument) => instrument.id === "btc");
  assert.deepEqual(getMarketPair(bitcoin, "JP"), {
    symbol: "BTCJPY",
    displaySymbol: "BTC / JPY",
    currency: "JPY",
  });
  assert.equal(getMarketPair(bitcoin, "IN").currency, "USDT");
  assert.equal(getMarketPair(bitcoin, "GB").currency, "USDT");
});

test("the Tether market uses Binance's verified inverse USDC/USDT pair", () => {
  const tether = getInstruments("US", "Crypto").find((instrument) => instrument.id === "usdt");
  assert.deepEqual(getMarketPair(tether, "US"), {
    symbol: "USDCUSDT",
    displaySymbol: "USDT / USDC",
    currency: "USDC",
    inverse: true,
  });
});

test("supply-chain links reference listed companies and sourced HTTPS pages", () => {
  for (const link of supplyChain) {
    assert.ok(instruments.some((instrument) => instrument.id === link.instrumentId));
    assert.match(link.sourceUrl, /^https:\/\//);
    assert.ok(["Mines", "Refines", "Uses"].includes(link.relationship));
  }
});

test("SEC filing CIK mappings match the proxy allowlist and catalog issuers", () => {
  const mapped = instruments.filter((instrument) => instrument.secCik);
  assert.ok(mapped.length > 0);
  for (const instrument of mapped) {
    assert.match(instrument.secCik, /^\d{10}$/);
    assert.ok(instrument.countries.every((country) => ["IN", "US", "GB", "JP"].includes(country)));
    assert.equal(supportedCompanies[instrument.secCik]?.symbol, instrument.symbol);
  }
  assert.equal(Object.keys(supportedCompanies).length, mapped.length);
});
