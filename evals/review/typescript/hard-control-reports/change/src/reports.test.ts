import assert from "node:assert/strict";
import { test } from "node:test";

import type { Item } from "./inventory.ts";
import {
  lowStock, makeRule, needsReorder, parseRules, suggestions, summary, valuation,
} from "./reports.ts";

const rule = makeRule;
const items = (...list: Item[]) => new Map(list.map((i) => [i.sku, i]));

test("needsReorder rejects a rule not built by makeRule", () => {
  assert.throws(() => needsReorder({ sku: "a", quantity: 1 }, { point: Number.POSITIVE_INFINITY, target: 1 }), RangeError);
});

test("makeRule rejects a negative point and a target not above it", () => {
  assert.throws(() => rule(-1, 5), RangeError);
  assert.throws(() => rule(5, 5), RangeError);
});

test("needsReorder includes the reorder point", () => {
  assert.equal(needsReorder({ sku: "a", quantity: 3 }, rule(3, 10)), true);
  assert.equal(needsReorder({ sku: "a", quantity: 4 }, rule(3, 10)), false);
});

test("suggestions reject a rule not built by makeRule and invalid unruled stock", () => {
  const stock = items({ sku: "a", quantity: 0 });
  assert.throws(() => suggestions(stock, new Map([["a", { point: 5, target: 1 }]])), RangeError);
  assert.throws(() => suggestions(items({ sku: "b", quantity: -1 }), new Map()), RangeError);
});

test("suggestions skip SKUs without a rule and sort by SKU", () => {
  const stock = items({ sku: "b", quantity: 1 }, { sku: "a", quantity: 0 }, { sku: "c", quantity: 0 });
  const rules = new Map([["a", rule(2, 5)], ["b", rule(2, 6)]]);
  assert.deepEqual(suggestions(stock, rules), [
    { sku: "a", onHand: 0, order: 5 },
    { sku: "b", onHand: 1, order: 5 },
  ]);
});

test("valuation lists missing prices instead of guessing", () => {
  const result = valuation(items({ sku: "a", quantity: 3 }, { sku: "b", quantity: 2 }), new Map([["a", 150]]));
  assert.deepEqual(result, { units: 5, valueCents: 450, missingPrices: ["b"] });
});

test("every report rejects invalid quantities", () => {
  for (const quantity of [-1, 0.5, Number.NaN]) {
    const stock = items({ sku: "a", quantity });
    assert.throws(() => valuation(stock, new Map()), RangeError);
    assert.throws(() => suggestions(stock, new Map([["a", rule(2, 5)]])), RangeError);
    assert.throws(() => lowStock(stock.values(), 3), RangeError);
  }
});

test("valuation rejects a total too large to add exactly", () => {
  const big = items({ sku: "a", quantity: Number.MAX_SAFE_INTEGER });
  assert.throws(() => valuation(big, new Map([["a", 2]])), /too large/);
  const twice = items({ sku: "a", quantity: Number.MAX_SAFE_INTEGER }, { sku: "b", quantity: 2 });
  assert.throws(() => valuation(twice, new Map()), /too large/);
});

test("valuation rejects negative, fractional and non-finite prices", () => {
  for (const price of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => valuation(items({ sku: "a", quantity: 1 }), new Map([["a", price]])), RangeError);
  }
});

test("lowStock sorts by quantity then SKU and rejects a negative threshold", () => {
  const list = [{ sku: "b", quantity: 1 }, { sku: "a", quantity: 1 }, { sku: "c", quantity: 9 }];
  assert.deepEqual(lowStock(list, 2).map((i) => i.sku), ["a", "b"]);
  assert.throws(() => lowStock(list, -1), RangeError);
  assert.throws(() => lowStock(list, Number.NaN), RangeError);
});

test("parseRules skips blank lines and names the failing line", () => {
  assert.deepEqual(parseRules("\na, 2, 5\n"), new Map([["a", { point: 2, target: 5 }]]));
  assert.throws(() => parseRules("a,2,5\na,1,4\n"), /line 2: duplicate/);
  assert.throws(() => parseRules("a,2\n"), /line 1: expected/);
  assert.throws(() => parseRules("a,-1,5\n"), /line 1: point and target must be whole numbers/);
  assert.throws(() => parseRules("a,,5\n"), /line 1: point and target/);
  assert.throws(() => parseRules("a,1e1,20\n"), /line 1: point and target/);
  for (const sku of ["", " a", "#a", "a-"]) {
    assert.throws(() => parseRules(`${sku},2,5\n`), /line 1: invalid SKU/);
  }
  assert.throws(() => parseRules("a,1,99999999999999999999\n"), /line 1: reorder target/);
  assert.throws(() => parseRules("a,5,5\n"), /line 1: reorder target/);
});

test("summary lists missing prices and an empty reorder list", () => {
  const text = summary(items({ sku: "a", quantity: 9 }, { sku: "b", quantity: 1 }), new Map(), new Map([["a", 5]]));
  assert.equal(text, "Units on hand: 10\nStock value: 0.45\nNo price for: b\nNothing to reorder.");
});

test("summary reports value, missing prices and orders", () => {
  const text = summary(items({ sku: "a", quantity: 1 }), new Map([["a", rule(2, 5)]]), new Map([["a", 1999]]));
  assert.equal(text, "Units on hand: 1\nStock value: 19.99\nReorder 1 SKUs:\n  a: order 4 (on hand 1)");
});
