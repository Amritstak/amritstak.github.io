export const BINANCE_API = "https://data-api.binance.vision";

export const timeframes = {
  "1D": { interval: "15m", limit: 96, lookbackMs: 24 * 60 * 60 * 1000 },
  "1W": { interval: "1h", limit: 168, lookbackMs: 7 * 24 * 60 * 60 * 1000 },
  "1M": { interval: "4h", limit: 180, lookbackMs: 30 * 24 * 60 * 60 * 1000 },
  "1Y": { interval: "1d", limit: 365, lookbackMs: 365 * 24 * 60 * 60 * 1000 },
  All: { interval: "1w", limit: 1000, lookbackMs: null },
};

function normalizeKline(row, inverse = false) {
  const [openTime, rawOpen, rawHigh, rawLow, rawClose] = row;
  const openValue = Number(rawOpen);
  const highValue = Number(rawHigh);
  const lowValue = Number(rawLow);
  const closeValue = Number(rawClose);
  const candle = {
    time: Math.floor(Number(openTime) / 1000),
    open: inverse ? 1 / openValue : openValue,
    high: inverse ? 1 / lowValue : highValue,
    low: inverse ? 1 / highValue : lowValue,
    close: inverse ? 1 / closeValue : closeValue,
    volume: Number(inverse ? row[7] : row[5]),
  };
  if (!Number.isFinite(candle.time) ||
      ![candle.open, candle.high, candle.low, candle.close, candle.volume].every(Number.isFinite) ||
      candle.open <= 0 || candle.high <= 0 || candle.low <= 0 || candle.close <= 0 || candle.volume < 0) {
    return null;
  }
  return candle;
}

export async function fetchBinanceCandles(symbol, timeframe, signal, inverse = false) {
  const options = timeframes[timeframe];
  if (!options) throw new Error(`Unsupported timeframe: ${timeframe}`);

  const params = new URLSearchParams({
    symbol,
    interval: options.interval,
    limit: String(options.limit),
  });
  const response = await fetch(`${BINANCE_API}/api/v3/klines?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Binance public market data returned HTTP ${response.status}`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error(payload?.msg || "Binance returned an unexpected candle response");
  }
  const candles = payload.map((row) => normalizeKline(row, inverse)).filter(Boolean);
  if (!candles.length) throw new Error("No candle data is available for this instrument");
  return candles;
}

export function parseBinanceSnapshot(payload, requestedSymbols, inverseSymbols = []) {
  if (!Array.isArray(payload)) {
    throw new Error("Binance returned an unexpected market snapshot");
  }
  const requested = new Set(requestedSymbols);
  const inverse = new Set(inverseSymbols);
  const rows = payload.flatMap((ticker) => {
    if (!ticker || !requested.has(ticker.symbol)) return [];
    const raw = {
      symbol: ticker.symbol,
      lastPrice: Number(ticker.lastPrice),
      highPrice: Number(ticker.highPrice),
      lowPrice: Number(ticker.lowPrice),
      priceChangePercent: Number(ticker.priceChangePercent),
      quoteVolume: Number(inverse.has(ticker.symbol) ? ticker.baseVolume : ticker.quoteVolume),
    };
    if (
      ![raw.lastPrice, raw.highPrice, raw.lowPrice, raw.priceChangePercent, raw.quoteVolume].every(Number.isFinite) ||
      raw.lastPrice <= 0 || raw.highPrice <= 0 || raw.lowPrice <= 0 || raw.quoteVolume < 0
    ) return [];
    if (!inverse.has(ticker.symbol)) return [raw];
    const growthFactor = 1 + raw.priceChangePercent / 100;
    if (growthFactor <= 0) return [];
    return [{
      ...raw,
      lastPrice: 1 / raw.lastPrice,
      highPrice: 1 / raw.lowPrice,
      lowPrice: 1 / raw.highPrice,
      priceChangePercent: (1 / growthFactor - 1) * 100,
    }];
  });
  if (!rows.length) throw new Error("Binance returned no valid data for the listed crypto pairs");
  return rows;
}

export async function fetchBinanceSnapshot(symbols, signal, inverseSymbols = []) {
  const requestedSymbols = [...new Set(symbols)].filter((symbol) => /^[A-Z0-9]{3,20}$/.test(symbol));
  if (!requestedSymbols.length) throw new Error("No supported Binance Spot symbols are configured");
  const params = new URLSearchParams({ symbols: JSON.stringify(requestedSymbols) });
  const response = await fetch(`${BINANCE_API}/api/v3/ticker/24hr?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Binance public market data returned HTTP ${response.status}`);
  }
  return parseBinanceSnapshot(await response.json(), requestedSymbols, inverseSymbols);
}

export function candleFromStream(kline, inverse = false) {
  if (!kline) return null;
  return normalizeKline([
    kline.t,
    kline.o,
    kline.h,
    kline.l,
    kline.c,
    kline.v,
    null,
    kline.q,
  ], inverse);
}

export function simpleMovingAverage(candles, period = 20) {
  if (candles.length < period) return [];
  const result = [];
  let sum = 0;
  for (let index = 0; index < candles.length; index += 1) {
    sum += candles[index].close;
    if (index >= period) sum -= candles[index - period].close;
    if (index >= period - 1) {
      result.push({ time: candles[index].time, value: sum / period });
    }
  }
  return result;
}

export function relativeStrengthIndex(candles, period = 14) {
  if (candles.length <= period) return [];
  let gains = 0;
  let losses = 0;
  for (let index = 1; index <= period; index += 1) {
    const change = candles[index].close - candles[index - 1].close;
    gains += Math.max(change, 0);
    losses += Math.max(-change, 0);
  }
  let averageGain = gains / period;
  let averageLoss = losses / period;
  const result = [];
  const value = () => averageGain === 0 && averageLoss === 0
    ? 50
    : averageLoss === 0
      ? 100
      : 100 - (100 / (1 + averageGain / averageLoss));
  result.push({ time: candles[period].time, value: value() });
  for (let index = period + 1; index < candles.length; index += 1) {
    const change = candles[index].close - candles[index - 1].close;
    averageGain = (averageGain * (period - 1) + Math.max(change, 0)) / period;
    averageLoss = (averageLoss * (period - 1) + Math.max(-change, 0)) / period;
    result.push({ time: candles[index].time, value: value() });
  }
  return result;
}

function exponentialMovingAverage(values, period) {
  if (values.length < period) return [];
  const result = [];
  const multiplier = 2 / (period + 1);
  let average = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
  result.push({ index: period - 1, value: average });
  for (let index = period; index < values.length; index += 1) {
    average = (values[index] - average) * multiplier + average;
    result.push({ index, value: average });
  }
  return result;
}

export function movingAverageConvergenceDivergence(candles) {
  const closes = candles.map((candle) => candle.close);
  const fast = exponentialMovingAverage(closes, 12);
  const slow = exponentialMovingAverage(closes, 26);
  const slowByIndex = new Map(slow.map((point) => [point.index, point.value]));
  const macd = fast
    .filter((point) => slowByIndex.has(point.index))
    .map((point) => ({ index: point.index, value: point.value - slowByIndex.get(point.index) }));
  const signal = exponentialMovingAverage(macd.map((point) => point.value), 9);
  const signalByIndex = new Map(signal.map((point) => [macd[point.index].index, point.value]));
  return {
    macd: macd.map((point) => ({ time: candles[point.index].time, value: point.value })),
    signal: macd
      .filter((point) => signalByIndex.has(point.index))
      .map((point) => ({ time: candles[point.index].time, value: signalByIndex.get(point.index) })),
  };
}

export function rebaseTo100(candles) {
  const firstClose = candles[0]?.close;
  if (!firstClose) return [];
  return candles.map((candle) => ({
    time: candle.time,
    value: (candle.close / firstClose) * 100,
  }));
}
