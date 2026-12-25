import test from "node:test";
import assert from "node:assert/strict";
import { parseNewsArticles } from "./news.js";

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
