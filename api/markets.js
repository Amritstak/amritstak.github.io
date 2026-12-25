export default async function handler(request, response) {
  response.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
  response.setHeader("Access-Control-Allow-Origin", "*");

  const key = process.env.FINNHUB_KEY;
  if (!key) {
    return response.status(200).json({ isSample: true, ticker: [], gainers: [], losers: [] });
  }

  const symbols = ["SPY", "QQQ", "AAPL", "NVDA", "TSLA"];

  try {
    const quotes = await Promise.all(symbols.map(async symbol => {
      const upstream = await fetch(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${encodeURIComponent(key)}`);
      if (!upstream.ok) throw new Error(`Market provider returned ${upstream.status}`);
      return { symbol, ...(await upstream.json()) };
    }));

    const ticker = quotes.slice(0, 5).map(item => ({
      name: item.symbol,
      value: item.c == null ? "N/A" : `$${Number(item.c).toFixed(2)}`,
      change: item.dp == null ? 0 : Number(item.dp)
    }));

    const sorted = [...ticker].sort((a, b) => b.change - a.change);
    const gainers = sorted.slice(0, 3).map(item => ({
      name: item.name,
      symbol: item.name,
      price: item.value,
      change: item.change
    }));
    const losers = [...sorted].slice(-3).reverse().map(item => ({
      name: item.name,
      symbol: item.name,
      price: item.value,
      change: item.change
    }));

    return response.status(200).json({ isSample: false, ticker, gainers, losers });
  } catch (error) {
    console.error(error);
    return response.status(502).json({ isSample: true, ticker: [], gainers: [], losers: [] });
  }
}
