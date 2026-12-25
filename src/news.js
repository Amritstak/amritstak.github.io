const GDELT_API = "https://api.gdeltproject.org/api/v2/doc/doc";
const CACHE_TTL_MS = 15 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 5_000;
const cache = new Map();
let lastRequestAt = 0;

export function parseNewsArticles(payload) {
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
      publishedAt: publishedAt && Number.isFinite(publishedAt.getTime()) ? publishedAt.toISOString() : null,
    }];
  }).filter((article) => article.title).slice(0, 5);
}

export async function fetchMoveNews(searchTerm, signal) {
  const term = typeof searchTerm === "string" ? searchTerm.trim() : "";
  if (!/^[a-z0-9 ]{2,40}$/i.test(term)) {
    throw new Error("A valid asset name is required to search news");
  }
  const cacheKey = term.toLocaleLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.articles;

  const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt));
  if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
  if (signal?.aborted) throw signal.reason || new DOMException("Request aborted", "AbortError");

  const params = new URLSearchParams({
    query: `"${term}"`,
    mode: "artlist",
    format: "json",
    sort: "DateDesc",
    maxrecords: "5",
    timespan: "1day",
  });
  lastRequestAt = Date.now();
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
  const articles = parseNewsArticles(payload);
  cache.set(cacheKey, { articles, fetchedAt: Date.now() });
  return articles;
}
