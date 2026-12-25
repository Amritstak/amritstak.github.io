import Parser from "rss-parser";

const parser = new Parser({ timeout: 10000 });

const positiveWords = ["gain", "gains", "rise", "rises", "rally", "surge", "record", "growth", "beats", "upgrade", "bullish", "profit", "strong", "recovery"];
const negativeWords = ["fall", "falls", "drop", "drops", "loss", "losses", "crash", "decline", "recession", "bearish", "miss", "downgrade", "weak", "risk", "warning"];

function scoreText(text) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  let score = 0;
  for (const word of words) {
    if (positiveWords.includes(word)) score += 1;
    if (negativeWords.includes(word)) score -= 1;
  }
  return words.length ? Math.max(-1, Math.min(1, score / 4)) : 0;
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=900");

  const region = (request.query.region || "World").trim();
  const topic = (request.query.topic || "Markets").trim();
  const query = [topic, region === "World" ? "global markets" : `${region} markets`].join(" ");
  const feedUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;

  try {
    const feed = await parser.parseURL(feedUrl);
    const items = (feed.items || []).slice(0, 30).map((item, index) => {
      const title = item.title || "Untitled";
      const summary = item.contentSnippet || title;
      return {
        id: item.guid || item.link || `story-${index}`,
        title,
        summary,
        source: item.source || item.creator || "Google News",
        publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
        url: item.link || "#",
        sentiment: scoreText(`${title} ${summary}`)
      };
    });
    return response.status(200).json({ items, updatedAt: new Date().toISOString() });
  } catch (error) {
    return response.status(502).json({ items: [], updatedAt: new Date().toISOString(), error: "Unable to refresh news" });
  }
}
