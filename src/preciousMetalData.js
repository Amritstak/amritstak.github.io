const PRECIOUS_METAL_API = "https://api.gold-api.com/price";
const preciousMetalSymbols = new Set(["XAU", "XAG"]);

export async function fetchPreciousMetalQuote(symbol, signal) {
  if (!preciousMetalSymbols.has(symbol)) {
    throw new Error("Unsupported precious metal symbol");
  }

  const response = await fetch(`${PRECIOUS_METAL_API}/${symbol}`, { signal });
  if (!response.ok) {
    throw new Error(`Precious metal market data returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  const price = Number(payload?.price);
  const updatedAt = new Date(payload?.updatedAt);
  if (
    payload?.symbol !== symbol ||
    payload?.currency !== "USD" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isFinite(updatedAt.getTime())
  ) {
    throw new Error("Precious metal market data returned an invalid quote");
  }

  return {
    symbol,
    name: symbol === "XAU" ? "Gold" : "Silver",
    price,
    currency: "USD",
    updatedAt,
  };
}
