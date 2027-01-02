import test from "node:test";
import assert from "node:assert/strict";
import { instruments } from "./catalog.js";
import { createMarketNewsQuery, fetchMarketNews, parseNewsArticles } from "./news.js";
import { getRecognizedNewsSource } from "./newsSources.js";

test("news parsing keeps safe linked stories and discards malformed entries", () => {
  const articles = parseNewsArticles({
    articles: [
      {
        title: "Bitcoin market update",
        url: "https://news.example/story",
        domain: "news.example",
        seendate: "20261225T120000Z",
      },
      { title: "Unsafe", url: "javascript:alert(1)" },
      { title: "Duplicate", url: "https://news.example/story" },
      { title: "", url: "https://news.example/empty" },
    ],
  });
  assert.deepEqual(articles, [{
    title: "Bitcoin market update",
    url: "https://news.example/story",
    domain: "news.example",
    publishedAt: "2026-12-25T12:00:00.000Z",
  }]);
});

test("news parser treats missing article data as an empty result", () => {
  assert.deepEqual(parseNewsArticles({}), []);
});

test("aggregate market news query includes the catalog names and crypto news terms", () => {
  const query = createMarketNewsQuery(instruments);
  assert.match(query, /"Reliance Industries"/);
  assert.match(query, /"Apple"/);
  assert.match(query, /"Bitcoin"/);
  assert.match(query, / OR /);
});

test("aggregate market news requests a bounded recent feed and keeps more than five safe stories", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = new URL(url);
    return {
      ok: true,
      text: async () => JSON.stringify({
        articles: Array.from({ length: 8 }, (_, index) => ({
          title: `Market headline ${index + 1}`,
          url: index === 7
            ? `https://news.example/story-${index + 1}`
            : `https://www.reuters.com/story-${index + 1}`,
          domain: index === 7 ? "news.example" : "www.reuters.com",
        })),
      }),
    };
  };
  try {
    const articles = await fetchMarketNews([
      { name: "Apple" },
      { name: "Bitcoin", newsTerm: "Bitcoin" },
    ], new AbortController().signal);
    assert.equal(requestUrl.searchParams.get("mode"), "artlist");
    assert.equal(requestUrl.searchParams.get("maxrecords"), "250");
    assert.match(requestUrl.searchParams.get("query"), /"Apple".*"Bitcoin"/);
    assert.equal(articles.length, 7);
    assert.equal(articles[0].publisher, "Reuters");
    assert.equal(articles[0].sourceId, "reuters");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("publisher matching accepts recognized domains and rejects deceptive suffixes", () => {
  assert.equal(getRecognizedNewsSource("www.reuters.com").id, "reuters");
  assert.equal(getRecognizedNewsSource("markets.reuters.com").id, "reuters");
  assert.equal(getRecognizedNewsSource("reuters.com.example.org"), null);
});
