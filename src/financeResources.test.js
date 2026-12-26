import test from "node:test";
import assert from "node:assert/strict";
import { financeResourceCategories, financeResources, financeMarkets } from "./financeResources.js";

test("finance resource directory uses unique IDs, known markets, topics, and HTTPS sources", () => {
  const ids = financeResources.map((resource) => resource.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const resource of financeResources) {
    assert.ok(["Global", "IN", "US", "GB", "JP"].includes(resource.market), resource.id);
    assert.ok(financeResourceCategories.includes(resource.category), resource.id);
    assert.match(resource.url, /^https:\/\//, resource.id);
    assert.ok(resource.agency && resource.description && resource.access, resource.id);
  }
});

test("directory covers every requested market, global sources, and legal materials", () => {
  for (const market of ["Global", "IN", "US", "GB", "JP"]) {
    assert.ok(financeResources.some((resource) => resource.market === market), market);
  }
  assert.ok(financeResourceCategories.includes("Laws & regulations"));
  assert.deepEqual(financeMarkets.map((market) => market.id), ["ALL", "Global", "IN", "US", "GB", "JP"]);
});
