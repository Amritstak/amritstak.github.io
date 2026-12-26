export const supportedCompanies = Object.freeze({
  "0000320193": { symbol: "AAPL", name: "Apple" },
  "0000789019": { symbol: "MSFT", name: "Microsoft" },
  "0001045810": { symbol: "NVDA", name: "NVIDIA" },
  "0001018724": { symbol: "AMZN", name: "Amazon" },
  "0001818874": { symbol: "SOFI", name: "SoFi Technologies" },
  "0001633917": { symbol: "PYPL", name: "PayPal" },
  "0001628280": { symbol: "CNCK", name: "Coincheck Group" },
  "0000831259": { symbol: "FCX", name: "Freeport-McMoRan" },
  "0001164727": { symbol: "NEM", name: "Newmont" },
  "0000764065": { symbol: "CLF", name: "Cleveland-Cliffs" },
  "0001675149": { symbol: "AA", name: "Alcoa" },
});

const allowedOrigins = new Set([
  "https://amritstak.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const requestWindowMs = 60_000;
const requestLimit = 15;
const maxRateBuckets = 10_000;
const rateBuckets = new Map();

function validFact(row) {
  return row &&
    typeof row.end === "string" &&
    typeof row.filed === "string" &&
    typeof row.val === "number" &&
    Number.isFinite(row.val) &&
    ["10-K", "10-Q"].includes(row.form);
}

function rowsForFacts(companyFacts, namespaces, concepts, unit) {
  const rows = [];
  for (const namespace of namespaces) {
    for (const concept of concepts) {
      const values = companyFacts?.facts?.[namespace]?.[concept]?.units?.[unit];
      if (Array.isArray(values)) {
        rows.push(...values.filter(validFact).map((row) => ({ ...row, concept })));
      }
    }
  }
  return rows;
}

function sameFiling(left, right) {
  if (left.end !== right.end) return false;
  if (left.accn && right.accn) return left.accn === right.accn;
  return left.form === right.form && left.filed === right.filed;
}

function newestFact(rows, end, filing) {
  return rows
    .filter((row) => row.end === end && sameFiling(row, filing))
    .sort((left, right) => right.filed.localeCompare(left.filed))[0] || null;
}

function longestDurationFact(rows, end, filing) {
  return rows
    .filter((row) =>
      row.end === end &&
      typeof row.start === "string" &&
      row.start <= row.end &&
      sameFiling(row, filing))
    .sort((left, right) =>
      left.start.localeCompare(right.start) ||
      right.filed.localeCompare(left.filed))[0] || null;
}

function firstMatchingFact(companyFacts, concepts, units, filing, duration = false) {
  for (const concept of concepts) {
    for (const unit of units) {
      const rows = rowsForFacts(companyFacts, ["us-gaap"], [concept], unit);
      const match = duration
        ? longestDurationFact(rows, filing.end, filing)
        : newestFact(rows, filing.end, filing);
      if (match) return match;
    }
  }
  return null;
}

function factValue(row) {
  return row ? Number(row.val) : null;
}

export function extractSecFundamentals(companyFacts, cik) {
  const company = supportedCompanies[cik];
  if (!company) throw new Error("This issuer is not enabled in the SEC proxy");

  const assets = rowsForFacts(companyFacts, ["us-gaap"], ["Assets"], "USD")
    .sort((left, right) => right.end.localeCompare(left.end) || right.filed.localeCompare(left.filed));
  const liabilities = rowsForFacts(companyFacts, ["us-gaap"], ["Liabilities"], "USD");
  const equity = rowsForFacts(companyFacts, ["us-gaap"], [
    "StockholdersEquity",
    "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
    "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterestAndTemporaryEquity",
  ], "USD");

  let selected = null;
  for (const assetFact of assets) {
    const liabilityFact = newestFact(liabilities, assetFact.end, assetFact);
    const equityFact = newestFact(equity, assetFact.end, assetFact);
    if (liabilityFact && equityFact) {
      selected = { assetFact, liabilityFact, equityFact };
      break;
    }
  }
  if (!selected) throw new Error("No matching reported balance sheet is available for this issuer");

  const shares = rowsForFacts(companyFacts, ["dei", "us-gaap"], [
    "EntityCommonStockSharesOutstanding",
  ], "shares").sort((left, right) =>
    right.end.localeCompare(left.end) || right.filed.localeCompare(left.filed))[0] || null;
  const matchingFiling = selected.assetFact;
  const cash = firstMatchingFact(companyFacts, [
    "CashAndCashEquivalentsAtCarryingValue",
    "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents",
  ], ["USD"], matchingFiling);
  const currentAssets = firstMatchingFact(companyFacts, ["AssetsCurrent"], ["USD"], matchingFiling);
  const currentLiabilities = firstMatchingFact(companyFacts, ["LiabilitiesCurrent"], ["USD"], matchingFiling);
  const revenue = firstMatchingFact(companyFacts, [
    "RevenueFromContractWithCustomerExcludingAssessedTax",
    "SalesRevenueNet",
    "Revenues",
  ], ["USD"], matchingFiling, true);
  const grossProfit = firstMatchingFact(companyFacts, ["GrossProfit"], ["USD"], matchingFiling, true);
  const operatingIncome = firstMatchingFact(companyFacts, ["OperatingIncomeLoss"], ["USD"], matchingFiling, true);
  const netIncome = firstMatchingFact(companyFacts, ["NetIncomeLoss"], ["USD"], matchingFiling, true);
  const operatingCashFlow = firstMatchingFact(companyFacts, [
    "NetCashProvidedByUsedInOperatingActivities",
    "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations",
  ], ["USD"], matchingFiling, true);
  const capitalExpenditures = firstMatchingFact(companyFacts, [
    "PaymentsToAcquirePropertyPlantAndEquipment",
    "PaymentsToAcquirePropertyPlantAndEquipmentAndIntangibleAssets",
  ], ["USD"], matchingFiling, true);
  const basicEarningsPerShare = firstMatchingFact(companyFacts, [
    "EarningsPerShareBasic",
  ], ["USD / shares", "USD/shares"], matchingFiling, true);
  const dilutedEarningsPerShare = firstMatchingFact(companyFacts, [
    "EarningsPerShareDiluted",
  ], ["USD / shares", "USD/shares"], matchingFiling, true);

  const assetsUsd = Number(selected.assetFact.val);
  const liabilitiesUsd = Number(selected.liabilityFact.val);
  const equityUsd = Number(selected.equityFact.val);
  const sharesOutstanding = shares ? Number(shares.val) : null;
  const incomePeriod = revenue || grossProfit || operatingIncome || netIncome;
  const cashFlowPeriod = operatingCashFlow || capitalExpenditures;
  return {
    cik,
    symbol: company.symbol,
    companyName: companyFacts.entityName || company.name,
    source: "SEC EDGAR Company Facts",
    currency: "USD",
    form: selected.assetFact.form,
    periodEnd: selected.assetFact.end,
    filedAt: selected.assetFact.filed,
    assetsUsd,
    liabilitiesUsd,
    reportedEquityUsd: equityUsd,
    cashAndEquivalentsUsd: factValue(cash),
    currentAssetsUsd: factValue(currentAssets),
    currentLiabilitiesUsd: factValue(currentLiabilities),
    netAssetsUsd: assetsUsd - liabilitiesUsd,
    sharesOutstanding: Number.isFinite(sharesOutstanding) && sharesOutstanding > 0
      ? sharesOutstanding
      : null,
    sharesAsOf: shares?.end || null,
    bookValuePerShareUsd: Number.isFinite(sharesOutstanding) && sharesOutstanding > 0
      ? equityUsd / sharesOutstanding
      : null,
    incomePeriodStart: incomePeriod?.start || null,
    incomePeriodEnd: incomePeriod?.end || null,
    revenueUsd: factValue(revenue),
    grossProfitUsd: factValue(grossProfit),
    operatingIncomeUsd: factValue(operatingIncome),
    netIncomeUsd: factValue(netIncome),
    basicEarningsPerShareUsd: factValue(basicEarningsPerShare),
    dilutedEarningsPerShareUsd: factValue(dilutedEarningsPerShare),
    cashFlowPeriodStart: cashFlowPeriod?.start || null,
    cashFlowPeriodEnd: cashFlowPeriod?.end || null,
    operatingCashFlowUsd: factValue(operatingCashFlow),
    capitalExpendituresUsd: factValue(capitalExpenditures),
  };
}

function jsonResponse(payload, status, origin = "*", extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      Vary: "Origin",
      ...extraHeaders,
    },
  });
}

function limited(ip) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.startedAt >= requestWindowMs) {
    if (!bucket && rateBuckets.size >= maxRateBuckets) {
      const oldestIp = rateBuckets.keys().next().value;
      if (oldestIp !== undefined) rateBuckets.delete(oldestIp);
    }
    rateBuckets.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  if (bucket.count <= requestLimit) return false;
  return true;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (origin && !allowedOrigins.has(origin)) {
      return jsonResponse({ error: "Origin is not allowed" }, 403);
    }
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin || "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          Vary: "Origin",
        },
      });
    }
    if (request.method !== "GET") {
      return jsonResponse({ error: "Only GET requests are supported" }, 405, origin || "*");
    }

    const match = url.pathname.match(/^\/companyfacts\/(\d{10})\/?$/);
    const cik = match?.[1];
    if (!cik || !supportedCompanies[cik]) {
      return jsonResponse({ error: "Issuer is not supported" }, 404, origin || "*");
    }
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (limited(ip)) {
      return jsonResponse(
        { error: "Too many requests; wait one minute before retrying" },
        429,
        origin || "*",
        { "Retry-After": "60" },
      );
    }
    const contactEmail = env.SEC_CONTACT_EMAIL?.trim();
    if (!contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return jsonResponse({ error: "Configure a valid SEC_CONTACT_EMAIL Worker secret" }, 503, origin || "*");
    }

    const cacheKey = new Request(`${url.origin}/__cache/companyfacts/${cik}`);
    const cache = caches.default;
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    const secResponse = await fetch(
      `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": `Market Ledger (contact: ${contactEmail})`,
        },
      },
    );
    if (!secResponse.ok) {
      const status = secResponse.status === 429 ? 429 : 502;
      return jsonResponse(
        { error: `SEC EDGAR returned HTTP ${secResponse.status}; verify the contact and try again later` },
        status,
        origin || "*",
        status === 429 ? { "Retry-After": "60" } : {},
      );
    }

    let companyFacts;
    try {
      companyFacts = await secResponse.json();
    } catch {
      return jsonResponse({ error: "SEC EDGAR returned an unreadable response" }, 502, origin || "*");
    }

    let snapshot;
    try {
      snapshot = extractSecFundamentals(companyFacts, cik);
    } catch (failure) {
      return jsonResponse({ error: failure.message }, 404, origin || "*");
    }

    const response = jsonResponse(snapshot, 200, "*", {
      "Cache-Control": "public, max-age=0, s-maxage=21600",
    });
    await cache.put(cacheKey, response.clone());
    return response;
  },
};
