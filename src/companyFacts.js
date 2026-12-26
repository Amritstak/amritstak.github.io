function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function parseSecFundamentals(payload, expectedCik) {
  if (!payload || payload.cik !== expectedCik) {
    throw new Error("SEC proxy returned data for an unexpected issuer");
  }
  if (!["10-K", "10-Q"].includes(payload.form) ||
      !isDate(payload.periodEnd) ||
      !isDate(payload.filedAt) ||
      payload.currency !== "USD" ||
      payload.source !== "SEC EDGAR Company Facts") {
    throw new Error("SEC proxy returned an invalid filing summary");
  }

  const values = [payload.assetsUsd, payload.liabilitiesUsd, payload.reportedEquityUsd];
  if (!values.every(Number.isFinite) || payload.assetsUsd < 0 || payload.liabilitiesUsd < 0) {
    throw new Error("SEC proxy returned invalid balance-sheet values");
  }
  const sharesOutstanding = payload.sharesOutstanding;
  if (sharesOutstanding !== null &&
      (!Number.isFinite(sharesOutstanding) || sharesOutstanding <= 0 || !isDate(payload.sharesAsOf))) {
    throw new Error("SEC proxy returned invalid shares-outstanding data");
  }

  const optionalValues = [
    "cashAndEquivalentsUsd",
    "currentAssetsUsd",
    "currentLiabilitiesUsd",
    "revenueUsd",
    "grossProfitUsd",
    "operatingIncomeUsd",
    "netIncomeUsd",
    "basicEarningsPerShareUsd",
    "dilutedEarningsPerShareUsd",
    "operatingCashFlowUsd",
    "capitalExpendituresUsd",
  ];
  const normalizedValues = Object.fromEntries(optionalValues.map((key) => {
    const value = payload[key] ?? null;
    if (value !== null && !Number.isFinite(value)) {
      throw new Error("SEC proxy returned invalid financial statement data");
    }
    return [key, value];
  }));
  const incomePeriodStart = payload.incomePeriodStart ?? null;
  const incomePeriodEnd = payload.incomePeriodEnd ?? null;
  const cashFlowPeriodStart = payload.cashFlowPeriodStart ?? null;
  const cashFlowPeriodEnd = payload.cashFlowPeriodEnd ?? null;
  if ((incomePeriodStart !== null || incomePeriodEnd !== null) &&
      (!isDate(incomePeriodStart) || incomePeriodEnd !== payload.periodEnd)) {
    throw new Error("SEC proxy returned an invalid income statement period");
  }
  if ((cashFlowPeriodStart !== null || cashFlowPeriodEnd !== null) &&
      (!isDate(cashFlowPeriodStart) || cashFlowPeriodEnd !== payload.periodEnd)) {
    throw new Error("SEC proxy returned an invalid cash flow period");
  }

  return {
    ...payload,
    ...normalizedValues,
    incomePeriodStart,
    incomePeriodEnd,
    cashFlowPeriodStart,
    cashFlowPeriodEnd,
    netAssetsUsd: payload.assetsUsd - payload.liabilitiesUsd,
    bookValuePerShareUsd: sharesOutstanding
      ? payload.reportedEquityUsd / sharesOutstanding
      : null,
  };
}

export async function fetchSecFundamentals(cik, proxyUrl, signal) {
  const normalizedCik = String(cik || "");
  if (!/^\d{10}$/.test(normalizedCik)) {
    throw new Error("A valid 10-digit SEC CIK is required");
  }
  if (!proxyUrl) {
    throw new Error("SEC filing proxy is not configured");
  }

  let baseUrl;
  try {
    baseUrl = new URL(proxyUrl);
  } catch {
    throw new Error("SEC filing proxy URL is invalid");
  }
  if (baseUrl.protocol !== "https:" &&
      !["localhost", "127.0.0.1"].includes(baseUrl.hostname)) {
    throw new Error("SEC filing proxy must use HTTPS");
  }
  const endpoint = `${baseUrl.href.replace(/\/+$/, "")}/companyfacts/${normalizedCik}`;
  const response = await fetch(endpoint, { signal });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("SEC filing proxy returned an unreadable response");
  }
  if (!response.ok) {
    throw new Error(payload?.error || `SEC filing proxy returned HTTP ${response.status}`);
  }
  return parseSecFundamentals(payload, normalizedCik);
}
