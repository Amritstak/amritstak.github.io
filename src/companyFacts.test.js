import test from "node:test";
import assert from "node:assert/strict";
import { fetchSecFundamentals, parseSecFundamentals } from "./companyFacts.js";

const validPayload = {
  cik: "0000320193",
  symbol: "AAPL",
  companyName: "Apple Inc.",
  source: "SEC EDGAR Company Facts",
  currency: "USD",
  form: "10-K",
  periodEnd: "2026-09-30",
  filedAt: "2026-11-01",
  assetsUsd: 100_000,
  liabilitiesUsd: 40_000,
  reportedEquityUsd: 60_000,
  netAssetsUsd: 60_000,
  sharesOutstanding: 10_000,
  sharesAsOf: "2026-11-01",
  bookValuePerShareUsd: 6,
};

test("SEC summaries validate issuer and recompute derived book values", () => {
  const summary = parseSecFundamentals({ ...validPayload, netAssetsUsd: -1, bookValuePerShareUsd: -1 }, "0000320193");
  assert.equal(summary.netAssetsUsd, 60_000);
  assert.equal(summary.bookValuePerShareUsd, 6);
  assert.throws(() => parseSecFundamentals(validPayload, "0000789019"), /unexpected issuer/i);
});

test("SEC summaries reject invalid filing and numeric data", () => {
  assert.throws(() => parseSecFundamentals({ ...validPayload, form: "8-K" }, "0000320193"), /invalid filing/i);
  assert.throws(() => parseSecFundamentals({ ...validPayload, assetsUsd: Number.NaN }, "0000320193"), /invalid balance-sheet/i);
  assert.throws(() => parseSecFundamentals({ ...validPayload, revenueUsd: Number.NaN }, "0000320193"), /invalid financial statement/i);
  assert.throws(() => parseSecFundamentals({
    ...validPayload,
    incomePeriodStart: "2026-01-01",
    incomePeriodEnd: "2026-06-30",
  }, "0000320193"), /invalid income statement period/i);
});

test("SEC fetch requires an HTTPS proxy and a supported CIK format", async () => {
  await assert.rejects(fetchSecFundamentals("123", "https://example.com"), /10-digit SEC CIK/);
  await assert.rejects(fetchSecFundamentals("0000320193", ""), /not configured/);
  await assert.rejects(fetchSecFundamentals("0000320193", "http://example.com"), /HTTPS/);
});
