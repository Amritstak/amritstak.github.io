import { getRecognizedNewsSource } from "./newsSources.js";

const GDELT_API = "https://api.gdeltproject.org/api/v2/doc/doc";
const CACHE_TTL_MS = 15 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 5_000;
const cache = new Map();
let lastRequestAt = 0;
let requestQueue = Promise.resolve();

const isValidNewsTerm = (term) => /^[a-z0-9][a-z0-9 &/.'-]{1,59}$/i.test(term);

export function parseNewsArticles(payload, limit = 5, { recognizedOnly = false } = {}) {
  if (!Array.isArray(payload?.articles)) return [];
  const seen = new Set();
  return payload.articles.flatMap((article) => {
    if (typeof article?.title !== "string" || typeof article?.url !== "string") return [];
    let url;
    try {
      url = new URL(article.url);
    } catch {
      return [];
    }
    if (url.protocol !== "https:" || seen.has(url.href)) return [];
    const source = getRecognizedNewsSource(url.hostname);
    if (recognizedOnly && !source) return [];
    seen.add(url.href);
    const rawDate = typeof article.seendate === "string" ? article.seendate : "";
    const dateMatch = rawDate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
    const publishedAt = dateMatch
      ? new Date(`${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}T${dateMatch[4]}:${dateMatch[5]}:${dateMatch[6]}Z`)
      : null;
    return [{
      title: article.title.trim(),
      url: url.href,
      domain: typeof article.domain === "string" ? article.domain : url.hostname,
      ...(source ? { sourceId: source.id, publisher: source.name } : {}),
      publishedAt: publishedAt && Number.isFinite(publishedAt.getTime()) ? publishedAt.toISOString() : null,
    }];
  }).filter((article) => article.title).slice(0, Math.max(1, Math.min(100, limit)));
}

export function createMarketNewsQuery(instrumentList) {
  const terms = [...new Set(instrumentList
    .map((instrument) => instrument.newsTerm || instrument.name)
    .filter((term) => typeof term === "string")
    .map((term) => term.trim())
    .filter(isValidNewsTerm))];
  if (!terms.length) throw new Error("No supported instruments are available for the market news feed");
  return `(${terms.map((term) => `"${term}"`).join(" OR ")})`;
}

async function waitForRequestSlot(signal) {
  const previous = requestQueue;
  let release;
  requestQueue = new Promise((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
    if (signal?.aborted) throw signal.reason || new DOMException("Request aborted", "AbortError");
    lastRequestAt = Date.now();
  } finally {
    release();
  }
}

async function fetchNewsQuery(query, cacheKey, signal, maxRecords, resultLimit, recognizedOnly = false) {
  const keyedCache = `${cacheKey}:${recognizedOnly ? "recognized" : "all"}`;
  const cached = cache.get(keyedCache);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.articles;

  await waitForRequestSlot(signal);

  const params = new URLSearchParams({
    query,
    mode: "artlist",
    format: "json",
    sort: "DateDesc",
    maxrecords: String(maxRecords),
    timespan: "1day",
  });
  const response = await fetch(`${GDELT_API}?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`GDELT news search returned HTTP ${response.status}`);
  }
  let payload;
  try {
    payload = JSON.parse(await response.text());
  } catch {
    if (!response.ok) {
      throw new Error(`GDELT news search returned HTTP ${response.status}`);
    }
    throw new Error("GDELT returned an unreadable news response");
  }
  const articles = parseNewsArticles(payload, resultLimit, { recognizedOnly });
  cache.set(keyedCache, { articles, fetchedAt: Date.now() });
  return articles;
}

export async function fetchMoveNews(searchTerm, signal) {
  const term = typeof searchTerm === "string" ? searchTerm.trim() : "";
  if (!isValidNewsTerm(term)) {
    throw new Error("A valid asset name is required to search news");
  }
  return fetchNewsQuery(`"${term}"`, `asset:${term.toLocaleLowerCase()}`, signal, 5, 5);
}

export async function fetchMarketNews(instrumentList, signal) {
  const query = createMarketNewsQuery(instrumentList);
  return fetchNewsQuery(query, `market:${query.toLocaleLowerCase()}`, signal, 250, 50, true);
}

export async function fetchInstrumentNews(searchTerm, signal) {
  const term = typeof searchTerm === "string" ? searchTerm.trim() : "";
  if (!isValidNewsTerm(term)) {
    throw new Error("A valid asset name is required to search news");
  }
  return fetchNewsQuery(`"${term}"`, `instrument:${term.toLocaleLowerCase()}`, signal, 250, 50, true);
}
