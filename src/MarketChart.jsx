import { useEffect, useRef } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  LineSeries,
  createChart,
} from "lightweight-charts";
import {
  movingAverageConvergenceDivergence,
  rebaseTo100,
  relativeStrengthIndex,
  simpleMovingAverage,
} from "./marketData.js";

function chartOptions(element, theme, height) {
  const light = theme === "light";
  return {
    autoSize: true,
    height,
    layout: {
      background: { type: ColorType.Solid, color: light ? "#ffffff" : "#0e151d" },
      textColor: light ? "#536675" : "#8b9ba9",
      attributionLogo: false,
    },
    grid: {
      vertLines: { color: light ? "#edf1f4" : "#1c2934" },
      horzLines: { color: light ? "#edf1f4" : "#1c2934" },
    },
    rightPriceScale: { borderColor: light ? "#d7e0e7" : "#23313e" },
    timeScale: {
      borderColor: light ? "#d7e0e7" : "#23313e",
      timeVisible: true,
      secondsVisible: false,
    },
    crosshair: { mode: 0 },
    width: element.clientWidth,
  };
}

function createMarketChart(element, theme, height) {
  return createChart(element, chartOptions(element, theme, height));
}

export default function MarketChart({
  candles,
  chartType,
  theme,
  showVolume,
  showSma,
  showRsi,
  showMacd,
  comparison,
  currency,
}) {
  const priceElement = useRef(null);
  const volumeElement = useRef(null);
  const rsiElement = useRef(null);
  const macdElement = useRef(null);
  const compareElement = useRef(null);
  const chartsRef = useRef(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    if (!priceElement.current) return undefined;
    fittedRef.current = false;

    const priceChart = createMarketChart(priceElement.current, theme, 390);
    const priceSeries = chartType === "Candles"
      ? priceChart.addSeries(CandlestickSeries, {
        upColor: "#20b88a",
        downColor: "#ec6671",
        borderUpColor: "#20b88a",
        borderDownColor: "#ec6671",
        wickUpColor: "#20b88a",
        wickDownColor: "#ec6671",
      })
      : chartType === "Area"
        ? priceChart.addSeries(AreaSeries, {
          lineColor: "#66b8f4",
          topColor: "rgba(102, 184, 244, .27)",
          bottomColor: "rgba(102, 184, 244, .015)",
          lineWidth: 2,
        })
        : priceChart.addSeries(LineSeries, {
          color: "#66b8f4",
          lineWidth: 2,
        });
    const smaSeries = priceChart.addSeries(LineSeries, {
      color: "#e5bf76",
      lineWidth: 1,
      title: "SMA 20",
      priceLineVisible: false,
      lastValueVisible: true,
    });

    const volumeChart = showVolume && volumeElement.current
      ? createMarketChart(volumeElement.current, theme, 95)
      : null;
    const volumeSeries = volumeChart
      ? volumeChart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "" })
      : null;
    if (volumeChart) {
      volumeChart.priceScale("").applyOptions({ scaleMargins: { top: 0.12, bottom: 0 } });
    }

    const rsiChart = showRsi && rsiElement.current
      ? createMarketChart(rsiElement.current, theme, 115)
      : null;
    const rsiSeries = rsiChart
      ? rsiChart.addSeries(LineSeries, {
        color: "#b18cff",
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        autoscaleInfoProvider: (original) => {
          const range = original();
          return range ? { ...range, priceRange: { minValue: 0, maxValue: 100 } } : null;
        },
      })
      : null;
    if (rsiSeries) {
      rsiSeries.createPriceLine({ price: 70, color: "#536170", lineWidth: 1, lineStyle: 2, title: "70" });
      rsiSeries.createPriceLine({ price: 30, color: "#536170", lineWidth: 1, lineStyle: 2, title: "30" });
    }

    const macdChart = showMacd && macdElement.current
      ? createMarketChart(macdElement.current, theme, 125)
      : null;
    const macdHistogram = macdChart
      ? macdChart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: true })
      : null;
    const macdLine = macdChart
      ? macdChart.addSeries(LineSeries, { color: "#69b5f3", lineWidth: 1, priceLineVisible: false })
      : null;
    const signalLine = macdChart
      ? macdChart.addSeries(LineSeries, { color: "#e5bf76", lineWidth: 1, priceLineVisible: false })
      : null;

    const compareChart = comparison && compareElement.current
      ? createMarketChart(compareElement.current, theme, 200)
      : null;
    const primaryCompareSeries = compareChart
      ? compareChart.addSeries(LineSeries, { color: "#69b5f3", lineWidth: 2, title: "Selected" })
      : null;
    const secondaryCompareSeries = compareChart
      ? compareChart.addSeries(LineSeries, { color: "#e5bf76", lineWidth: 2, title: "Compared" })
      : null;

    const charts = [priceChart, volumeChart, rsiChart, macdChart, compareChart].filter(Boolean);
    let syncing = false;
    const subscriptions = charts.map((chart) => {
      const handler = (range) => {
        if (!range || syncing) return;
        syncing = true;
        charts.forEach((other) => {
          if (other !== chart) other.timeScale().setVisibleLogicalRange(range);
        });
        syncing = false;
      };
      chart.timeScale().subscribeVisibleLogicalRangeChange(handler);
      return [chart, handler];
    });
    chartsRef.current = {
      charts,
      priceSeries,
      smaSeries,
      volumeSeries,
      rsiSeries,
      macdHistogram,
      macdLine,
      signalLine,
      primaryCompareSeries,
      secondaryCompareSeries,
    };

    return () => {
      subscriptions.forEach(([chart, handler]) => chart.timeScale().unsubscribeVisibleLogicalRangeChange(handler));
      charts.forEach((chart) => chart.remove());
      chartsRef.current = null;
    };
  }, [chartType, theme, showVolume, showRsi, showMacd, Boolean(comparison)]);

  useEffect(() => {
    const chart = chartsRef.current;
    if (!chart || !candles.length) return;
    if (chartType === "Candles") {
      chart.priceSeries.setData(candles.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })));
    } else {
      chart.priceSeries.setData(candles.map(({ time, close }) => ({ time, value: close })));
    }
    chart.smaSeries.setData(showSma ? simpleMovingAverage(candles, 20) : []);
    chart.volumeSeries?.setData(candles.map((candle) => ({
      time: candle.time,
      value: candle.volume,
      color: candle.close >= candle.open ? "rgba(32, 184, 138, .45)" : "rgba(236, 102, 113, .45)",
    })));
    chart.rsiSeries?.setData(relativeStrengthIndex(candles, 14));

    if (chart.macdHistogram && chart.macdLine && chart.signalLine) {
      const result = movingAverageConvergenceDivergence(candles);
      const signalByTime = new Map(result.signal.map((point) => [point.time, point.value]));
      chart.macdHistogram.setData(result.macd.map((point) => ({
        ...point,
        color: point.value >= (signalByTime.get(point.time) ?? 0)
          ? "rgba(32, 184, 138, .65)"
          : "rgba(236, 102, 113, .65)",
      })));
      chart.macdLine.setData(result.macd);
      chart.signalLine.setData(result.signal);
    }

    if (chart.primaryCompareSeries && chart.secondaryCompareSeries && comparison?.candles?.length) {
      chart.primaryCompareSeries.setData(rebaseTo100(candles));
      chart.secondaryCompareSeries.setData(rebaseTo100(comparison.candles));
    }
    if (!fittedRef.current) {
      chart.charts.forEach((item) => item.timeScale().fitContent());
      fittedRef.current = true;
    }
  }, [candles, chartType, showSma, comparison]);

  return (
    <div className="chart-stack">
      <div className="price-chart" ref={priceElement} aria-label={`${chartType} price chart`} />
      {showVolume && <div className="indicator-chart volume-chart" ref={volumeElement} aria-label="Trading volume chart" />}
      {showRsi && (
        <section className="indicator-block">
          <div><strong>RSI · 14</strong><span>Relative Strength Index</span></div>
          <div className="indicator-chart" ref={rsiElement} aria-label="Relative Strength Index chart" />
        </section>
      )}
      {showMacd && (
        <section className="indicator-block">
          <div><strong>MACD · 12, 26, 9</strong><span>Moving Average Convergence Divergence</span></div>
          <div className="indicator-chart" ref={macdElement} aria-label="MACD chart" />
        </section>
      )}
      {comparison && (
        <section className="indicator-block comparison-block">
          <div>
            <strong>Relative performance · rebased to 100</strong>
            <span>{comparison.primaryName} vs. {comparison.name}</span>
          </div>
          <div className="compare-legend"><i />{comparison.primarySymbol}<i />{comparison.symbol}</div>
          <div className="indicator-chart compare-chart" ref={compareElement} aria-label="Relative performance comparison chart" />
        </section>
      )}
      <p className="chart-attribution">
        <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">TradingView Lightweight Charts™</a> · Copyright © 2025 TradingView, Inc. · quote currency {currency}
      </p>
    </div>
  );
}
