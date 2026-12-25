export default async function handler(request, response) {
  response.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
  response.setHeader("Access-Control-Allow-Origin", "*");

  const key = process.env.NEWSAPI_KEY;
  if (!key) {
    return response.status(200).json({ isSample: true, data: [] });
  }

  const country = request.query.country || "World";
  const category = request.query.category || "All";
  const queryParts = [
    "stock market",
    country === "World" ? "" : country,
    category === "All" ? "finance economy" : category
  ].filter(Boolean);

  const countryCode = country === "USA" ? "us" :
    country === "UK" ? "gb" :
    country === "India" ? "in" :
    country === "Australia" ? "au" :
    country === "Japan" ? "jp" :
    country === "China" ? "cn" : "";

  const params = new URLSearchParams({
    language: "en",
    sortBy: "publishedAt",
    pageSize: "30"
  });
  if (countryCode) params.set("country", countryCode);
  else params.set("q", queryParts.join(" "));

  try {
    const upstream = await fetch(`https://newsapi.org/v2/top-headlines?${params}`, {
      headers: { "X-Api-Key": key }
    });
    if (!upstream.ok) throw new Error(`News provider returned ${upstream.status}`);
    const payload = await upstream.json();
    const data = (payload.articles || []).map((article, index) => ({
      id: `live-${article.url || index}`,
      featured: index === 0,
      headline: article.title || "Untitled",
      summary: article.description || "Open the original article for the full report.",
      source: article.source?.name || "News source",
      time: article.publishedAt
        ? new Date(article.publishedAt).toLocaleString("en", { hour: "2-digit", minute: "2-digit" })
        : "Recently",
      country,
      category: category === "All" ? "Stock Market" : category,
      url: article.url || "#"
    }));
    return response.status(200).json({ isSample: false, data });
  } catch (error) {
    console.error(error);
    return response.status(502).json({ isSample: true, data: [] });
  }
}
