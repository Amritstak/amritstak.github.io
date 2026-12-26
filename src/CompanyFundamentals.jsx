import { useEffect, useState } from "react";
import { fetchSecFundamentals } from "./companyFacts.js";

function formatUsd(value) {
  return value.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function formatUsdPerShare(value) {
  return value.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatShares(value) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export default function CompanyFundamentals({ instrument, proxyUrl }) {
  const [result, setResult] = useState({ status: "loading", data: null, error: "" });

  useEffect(() => {
    if (!instrument.secCik) {
      setResult({ status: "unsupported", data: null, error: "" });
      return undefined;
    }
    if (!proxyUrl) {
      setResult({ status: "unconfigured", data: null, error: "" });
      return undefined;
    }

    const controller = new AbortController();
    setResult({ status: "loading", data: null, error: "" });
    fetchSecFundamentals(instrument.secCik, proxyUrl, controller.signal)
      .then((data) => setResult({ status: "ready", data, error: "" }))
      .catch((failure) => {
        if (failure.name !== "AbortError") {
          setResult({ status: "error", data: null, error: failure.message });
        }
      });
    return () => controller.abort();
  }, [instrument.secCik, proxyUrl]);

  return (
    <section className="fundamentals-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">OFFICIAL COMPANY FILINGS</p>
          <h3>Balance sheet &amp; book value</h3>
        </div>
        <span className="instrument-count">SEC EDGAR · USD</span>
      </div>
      <p className="fundamentals-warning">These are reported accounting figures, not a live share quote, market capitalization, or investment recommendation.</p>
      {result.status === "unconfigured" && (
        <div className="data-unavailable">
          <h3>Free SEC fundamentals are not connected yet</h3>
          <p>Deploy the SEC Worker and set the repository Actions variable <code>SEC_PROXY_URL</code>. Setup instructions are in the README.</p>
        </div>
      )}
      {result.status === "unsupported" && (
        <div className="data-unavailable">
          <h3>No SEC issuer mapping is configured</h3>
          <p>Verified balance-sheet data is currently mapped for selected SEC-reporting companies only.</p>
        </div>
      )}
      {result.status === "loading" && <p className="fundamentals-status">Loading the latest available SEC filing…</p>}
      {result.status === "error" && (
        <div className="data-unavailable">
          <h3>SEC filing data unavailable</h3>
          <p>{result.error}</p>
        </div>
      )}
      {result.status === "ready" && (
        <>
          <p className="fundamentals-status">
            {result.data.companyName} · {result.data.form} period ending {result.data.periodEnd} · filed {result.data.filedAt}
          </p>
          <div className="fundamentals-grid">
            <div><span>Total assets</span><strong>{formatUsd(result.data.assetsUsd)}</strong></div>
            <div><span>Total liabilities</span><strong>{formatUsd(result.data.liabilitiesUsd)}</strong></div>
            <div><span>Reported shareholders' equity</span><strong>{formatUsd(result.data.reportedEquityUsd)}</strong></div>
            <div><span>Net assets · assets minus liabilities</span><strong>{formatUsd(result.data.netAssetsUsd)}</strong></div>
            {result.data.cashAndEquivalentsUsd !== null && (
              <div><span>Cash and cash equivalents</span><strong>{formatUsd(result.data.cashAndEquivalentsUsd)}</strong></div>
            )}
            {result.data.currentAssetsUsd !== null && (
              <div><span>Current assets</span><strong>{formatUsd(result.data.currentAssetsUsd)}</strong></div>
            )}
            {result.data.currentLiabilitiesUsd !== null && (
              <div><span>Current liabilities</span><strong>{formatUsd(result.data.currentLiabilitiesUsd)}</strong></div>
            )}
            {result.data.sharesOutstanding ? (
              <div><span>Shares outstanding · {result.data.sharesAsOf}</span><strong>{formatShares(result.data.sharesOutstanding)}</strong></div>
            ) : null}
            {result.data.bookValuePerShareUsd !== null ? (
              <div><span>Book value per share · not market price</span><strong>{formatUsdPerShare(result.data.bookValuePerShareUsd)}</strong></div>
            ) : null}
            {result.data.revenueUsd !== null && (
              <div><span>Revenue · reported period</span><strong>{formatUsd(result.data.revenueUsd)}</strong></div>
            )}
            {result.data.grossProfitUsd !== null && (
              <div><span>Gross profit · reported period</span><strong>{formatUsd(result.data.grossProfitUsd)}</strong></div>
            )}
            {result.data.operatingIncomeUsd !== null && (
              <div><span>Operating income · reported period</span><strong>{formatUsd(result.data.operatingIncomeUsd)}</strong></div>
            )}
            {result.data.netIncomeUsd !== null && (
              <div><span>Net income · reported period</span><strong>{formatUsd(result.data.netIncomeUsd)}</strong></div>
            )}
            {result.data.basicEarningsPerShareUsd !== null && (
              <div><span>Basic earnings per share</span><strong>{formatUsdPerShare(result.data.basicEarningsPerShareUsd)}</strong></div>
            )}
            {result.data.dilutedEarningsPerShareUsd !== null && (
              <div><span>Diluted earnings per share</span><strong>{formatUsdPerShare(result.data.dilutedEarningsPerShareUsd)}</strong></div>
            )}
            {result.data.operatingCashFlowUsd !== null && (
              <div><span>Operating cash flow · reported period</span><strong>{formatUsd(result.data.operatingCashFlowUsd)}</strong></div>
            )}
            {result.data.capitalExpendituresUsd !== null && (
              <div><span>Capital expenditures · reported period</span><strong>{formatUsd(result.data.capitalExpendituresUsd)}</strong></div>
            )}
          </div>
          {result.data.incomePeriodStart && (
            <p className="fundamentals-status">Income statement period: {result.data.incomePeriodStart} to {result.data.incomePeriodEnd}</p>
          )}
          {result.data.cashFlowPeriodStart && (
            <p className="fundamentals-status">Cash flow period: {result.data.cashFlowPeriodStart} to {result.data.cashFlowPeriodEnd}</p>
          )}
          <p className="fundamentals-method">
            Net assets = reported assets − reported liabilities. Book value per share = reported shareholders' equity ÷ reported common shares outstanding; the two filing dates are shown separately.
          </p>
          <p className="fundamentals-source">
            Source: <a href={`https://www.sec.gov/edgar/browse/?CIK=${result.data.cik}`} target="_blank" rel="noreferrer">SEC EDGAR Company Facts</a>
          </p>
        </>
      )}
    </section>
  );
}
