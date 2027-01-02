import { useEffect, useState } from "react";
import { fetchPreciousMetalQuote } from "./preciousMetalData.js";

function formatPrice(quote) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: quote.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(quote.price);
}

export default function PreciousMetalQuote({ instrument }) {
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let requestPending = false;

    const refresh = async () => {
      if (requestPending) return;
      requestPending = true;
      try {
        const nextQuote = await fetchPreciousMetalQuote(instrument.symbol, controller.signal);
        if (active) {
          setQuote(nextQuote);
          setError("");
        }
      } catch (failure) {
        if (active && failure.name !== "AbortError") setError(failure.message);
      } finally {
        requestPending = false;
        if (active) setLoading(false);
      }
    };

    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [instrument.symbol]);

  return (
    <section className="precious-metal-quote" aria-live="polite">
      <div className="precious-metal-quote-heading">
        <div>
          <p className="eyebrow">PRECIOUS METAL SPOT</p>
          <h3>{instrument.name} market</h3>
        </div>
        <span>{quote ? `Updated ${quote.updatedAt.toLocaleString()}` : loading ? "Loading…" : "Unavailable"}</span>
      </div>
      {quote && (
        <div className="precious-metal-quote-value">
          <span>{quote.symbol} / USD</span>
          <strong>{formatPrice(quote)}</strong>
          <small>per ounce</small>
        </div>
      )}
      {error && <p className="precious-metal-quote-error" role="alert">{error}</p>}
      {!quote && loading && <p className="precious-metal-quote-note">Loading the latest public spot quote…</p>}
      <p className="precious-metal-quote-note">
        Source: <a href="https://gold-api.com/" target="_blank" rel="noopener noreferrer">Gold API</a>. Quote only; historical chart data is not available here. Prices are informational and may be inaccurate or delayed.
      </p>
    </section>
  );
}
