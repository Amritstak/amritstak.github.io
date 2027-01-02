import test from "node:test";
import assert from "node:assert/strict";
import { instruments } from "./catalog.js";
import { getCompanySources } from "./companySources.js";

test("public company listings have official source links", () => {
  const publicCompanies = instruments.filter((instrument) =>
    !["Crypto", "Forex", "Indices", "Precious Metals"].includes(instrument.category) &&
    instrument.exchange !== "Private");

  assert.ok(publicCompanies.length > 0);
  for (const instrument of publicCompanies) {
    const sources = getCompanySources(instrument);
    assert.ok(sources.some((source) => source.label === "Official company website"), instrument.id);
    assert.ok(sources.every((source) => source.url.startsWith("https://")), instrument.id);
  }
});

test("filing links route to the appropriate primary source", () => {
  const apple = getCompanySources(instruments.find((instrument) => instrument.id === "aapl"));
  assert.ok(apple.some((source) => source.url.includes("sec.gov/edgar/browse")));

  const reliance = getCompanySources(instruments.find((instrument) => instrument.id === "reliance"));
  assert.ok(reliance.some((source) => source.url.includes("nseindia.com")));

  const hsbc = getCompanySources(instruments.find((instrument) => instrument.id === "hsba"));
  assert.ok(hsbc.some((source) => source.url.includes("company-information.service.gov.uk")));

  const toyota = getCompanySources(instruments.find((instrument) => instrument.id === "7203"));
  assert.ok(toyota.some((source) => source.url.includes("edinet-fsa.go.jp")));
});
