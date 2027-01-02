import test from "node:test";
import assert from "node:assert/strict";
import { fetchPreciousMetalQuote } from "./preciousMetalData.js";

test("precious metal quotes validate and normalize Gold API responses", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = url;
    return {
      ok: true,
      json: async () => ({
        symbol: "XAU",
        currency: "USD",
        price: 3577.62,
        updatedAt: "2027-01-02T16:32:02Z",
      }),
    };
  };
  try {
    const quote = await fetchPreciousMetalQuote("XAU", new AbortController().signal);
    assert.equal(requestUrl, "https://api.gold-api.com/price/XAU");
    assert.deepEqual(quote, {
      symbol: "XAU",
      name: "Gold",
      price: 3577.62,
      currency: "USD",
      updatedAt: new Date("2027-01-02T16:32:02Z"),
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("precious metal quote rejects unsupported symbols and malformed data", async () => {
  await assert.rejects(fetchPreciousMetalQuote("BTC"), /unsupported/i);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ symbol: "XAG", currency: "USD", price: 0, updatedAt: "invalid" }),
  });
  try {
    await assert.rejects(fetchPreciousMetalQuote("XAG"), /invalid quote/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
