import test from "node:test";
import assert from "node:assert/strict";
import {
  candleFromStream,
  movingAverageConvergenceDivergence,
  parseBinanceSnapshot,
  rebaseTo100,
  relativeStrengthIndex,
  simpleMovingAverage,
  timeframes,
} from "./marketData.js";

const candles = Array.from({ length: 50 }, (_, index) => ({
  time: 1_700_000_000 + index * 60,
  open: 100 + index,
  high: 101 + index,
  low: 99 + index,
  close: 100 + index,
  volume: index + 1,
}));

test("timeframes use bounded real-market candle requests", () => {
  assert.deepEqual(timeframes["1D"], { interval: "15m", limit: 96, lookbackMs: 86_400_000 });
  assert.equal(timeframes.All.interval, "1w");
  assert.equal(timeframes.All.limit, 1000);
});

test("snapshot parsing accepts only requested symbols and valid real ticker values", () => {
  const snapshot = parseBinanceSnapshot([
    {
      symbol: "BTCUSDT",
      lastPrice: "101",
      highPrice: "110",
      lowPrice: "90",
      priceChangePercent: "2.5",
      quoteVolume: "1000",
    },
    {
      symbol: "ETHUSDT",
      lastPrice: "0",
      highPrice: "10",
      lowPrice: "1",
      priceChangePercent: "1",
      quoteVolume: "20",
    },
    {
      symbol: "UNREQUESTED",
      lastPrice: "5",
      highPrice: "6",
      lowPrice: "4",
      priceChangePercent: "1",
      quoteVolume: "10",
    },
  ], ["BTCUSDT", "ETHUSDT"]);
  assert.deepEqual(snapshot, [{
    symbol: "BTCUSDT",
    lastPrice: 101,
    highPrice: 110,
    lowPrice: 90,
    priceChangePercent: 2.5,
    quoteVolume: 1000,
  }]);
  assert.throws(() => parseBinanceSnapshot([], ["BTCUSDT"]), /no valid data/i);
});

test("inverse market snapshots swap ranges and reverse the percentage move", () => {
  const [snapshot] = parseBinanceSnapshot([{
    symbol: "USDCUSDT",
    lastPrice: "2",
    highPrice: "2.2",
    lowPrice: "1.8",
    priceChangePercent: "10",
    quoteVolume: "24",
    baseVolume: "12",
  }], ["USDCUSDT"], ["USDCUSDT"]);
  assert.equal(snapshot.lastPrice, 0.5);
  assert.equal(snapshot.highPrice, 1 / 1.8);
  assert.equal(snapshot.lowPrice, 1 / 2.2);
  assert.equal(snapshot.priceChangePercent, (1 / 1.1 - 1) * 100);
  assert.equal(snapshot.quoteVolume, 12);
});

test("stream candles are parsed and invalid values are rejected", () => {
  assert.deepEqual(candleFromStream({ t: 60_000, o: "10", h: "12", l: "9", c: "11", v: "4" }), {
    time: 60, open: 10, high: 12, low: 9, close: 11, volume: 4,
  });
  assert.equal(candleFromStream({ t: 1, o: "0", h: "1", l: "0", c: "1", v: "1" }), null);
});

test("inverse stream candles swap price ranges and use quote volume", () => {
  assert.deepEqual(candleFromStream({
    t: 60_000,
    o: "2",
    h: "4",
    l: "1",
    c: "2.5",
    v: "7",
    q: "10",
  }, true), {
    time: 60,
    open: 0.5,
    high: 1,
    low: 0.25,
    close: 0.4,
    volume: 10,
  });
});

test("moving average and RSI return correctly aligned values", () => {
  assert.deepEqual(simpleMovingAverage(candles, 3).slice(0, 2), [
    { time: candles[2].time, value: 101 },
    { time: candles[3].time, value: 102 },
  ]);
  assert.equal(relativeStrengthIndex(candles, 14)[0].value, 100);
  assert.deepEqual(simpleMovingAverage(candles.slice(0, 2), 3), []);
  assert.equal(relativeStrengthIndex(candles.map((candle) => ({ ...candle, close: 10 })), 14)[0].value, 50);
});

test("MACD creates aligned MACD and signal series", () => {
  const result = movingAverageConvergenceDivergence(candles);
  assert.equal(result.macd.length, candles.length - 25);
  assert.equal(result.signal.length, candles.length - 33);
  assert.equal(result.macd[0].time, candles[25].time);
  assert.equal(result.signal[0].time, candles[33].time);
});

test("comparison data rebases real candles to a common start value", () => {
  assert.deepEqual(rebaseTo100(candles.slice(0, 2)), [
    { time: candles[0].time, value: 100 },
    { time: candles[1].time, value: 101 },
  ]);
  assert.deepEqual(rebaseTo100([]), []);
});
