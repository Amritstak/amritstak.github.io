import test from "node:test";
import assert from "node:assert/strict";
import worker, { extractSecFundamentals } from "./sec-proxy.js";

const accession = "0000320193-26-000001";

function fact(val, end = "2026-09-30", filed = "2026-11-01", accn = accession) {
  return { val, end, filed, accn, form: "10-K" };
}

function durationFact(val, start, end = "2026-09-30", filed = "2026-11-01", accn = accession) {
  return { ...fact(val, end, filed, accn), start };
}

function fixture() {
  return {
    entityName: "Apple Inc.",
    facts: {
      "us-gaap": {
        Assets: { units: { USD: [fact(100_000), fact(90_000, "2025-09-30", "2025-11-01", "older")] } },
        Liabilities: { units: { USD: [fact(40_000), fact(35_000, "2025-09-30", "2025-11-01", "older")] } },
        StockholdersEquity: { units: { USD: [fact(60_000), fact(55_000, "2025-09-30", "2025-11-01", "older")] } },
        CashAndCashEquivalentsAtCarryingValue: { units: { USD: [fact(20_000)] } },
        AssetsCurrent: { units: { USD: [fact(45_000)] } },
        LiabilitiesCurrent: { units: { USD: [fact(18_000)] } },
        RevenueFromContractWithCustomerExcludingAssessedTax: {
          units: { USD: [durationFact(120_000, "2025-10-01")] },
        },
        GrossProfit: { units: { USD: [durationFact(55_000, "2025-10-01")] } },
        OperatingIncomeLoss: { units: { USD: [durationFact(30_000, "2025-10-01")] } },
        NetIncomeLoss: { units: { USD: [durationFact(24_000, "2025-10-01")] } },
        NetCashProvidedByUsedInOperatingActivities: {
          units: { USD: [durationFact(33_000, "2025-10-01")] },
        },
        PaymentsToAcquirePropertyPlantAndEquipment: {
          units: { USD: [durationFact(8_000, "2025-10-01")] },
        },
        EarningsPerShareBasic: { units: { "USD / shares": [durationFact(2.4, "2025-10-01")] } },
        EarningsPerShareDiluted: { units: { "USD / shares": [durationFact(2.3, "2025-10-01")] } },
      },
      dei: {
        EntityCommonStockSharesOutstanding: { units: { shares: [fact(10_000)] } },
      },
    },
  };
}

test("SEC fundamentals use a matching reported filing and label derived book value", () => {
  const snapshot = extractSecFundamentals(fixture(), "0000320193");
  assert.equal(snapshot.companyName, "Apple Inc.");
  assert.equal(snapshot.periodEnd, "2026-09-30");
  assert.equal(snapshot.assetsUsd, 100_000);
  assert.equal(snapshot.liabilitiesUsd, 40_000);
  assert.equal(snapshot.reportedEquityUsd, 60_000);
  assert.equal(snapshot.netAssetsUsd, 60_000);
  assert.equal(snapshot.sharesOutstanding, 10_000);
  assert.equal(snapshot.bookValuePerShareUsd, 6);
  assert.equal(snapshot.cashAndEquivalentsUsd, 20_000);
  assert.equal(snapshot.currentAssetsUsd, 45_000);
  assert.equal(snapshot.currentLiabilitiesUsd, 18_000);
  assert.equal(snapshot.revenueUsd, 120_000);
  assert.equal(snapshot.incomePeriodStart, "2025-10-01");
  assert.equal(snapshot.grossProfitUsd, 55_000);
  assert.equal(snapshot.operatingIncomeUsd, 30_000);
  assert.equal(snapshot.netIncomeUsd, 24_000);
  assert.equal(snapshot.basicEarningsPerShareUsd, 2.4);
  assert.equal(snapshot.dilutedEarningsPerShareUsd, 2.3);
  assert.equal(snapshot.operatingCashFlowUsd, 33_000);
  assert.equal(snapshot.capitalExpendituresUsd, 8_000);
  assert.equal(snapshot.source, "SEC EDGAR Company Facts");
});

test("SEC fundamentals reject unsupported issuers and mismatched balance sheets", () => {
  assert.throws(() => extractSecFundamentals(fixture(), "0000000000"), /not enabled/i);
  const incomplete = fixture();
  incomplete.facts["us-gaap"].Liabilities.units.USD.forEach((row) => {
    row.accn = "different-filing";
  });
  assert.throws(() => extractSecFundamentals(incomplete, "0000320193"), /matching reported balance sheet/i);
  const invalidValue = fixture();
  invalidValue.facts["us-gaap"].Assets.units.USD.forEach((row) => {
    row.val = null;
  });
  assert.throws(() => extractSecFundamentals(invalidValue, "0000320193"), /matching reported balance sheet/i);
});

test("book value per share is omitted when reported shares are missing", () => {
  const missingShares = fixture();
  delete missingShares.facts.dei;
  const snapshot = extractSecFundamentals(missingShares, "0000320193");
  assert.equal(snapshot.sharesOutstanding, null);
  assert.equal(snapshot.bookValuePerShareUsd, null);
});

test("SEC proxy rejects unknown origins and requires its contact secret", async () => {
  const blockedOrigin = await worker.fetch(
    new Request("https://worker.example/companyfacts/0000320193", {
      headers: { Origin: "https://untrusted.example" },
    }),
    {},
  );
  assert.equal(blockedOrigin.status, 403);

  const missingSecret = await worker.fetch(
    new Request("https://worker.example/companyfacts/0000320193", {
      headers: { Origin: "https://amritstak.github.io" },
    }),
    {},
  );
  assert.equal(missingSecret.status, 503);
  assert.match((await missingSecret.json()).error, /SEC_CONTACT_EMAIL/);
});
