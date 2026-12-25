import { expect, it } from "vitest";

import type { Item } from "./inventory.ts";
import {
  lowStock, makeRule, needsReorder, parseRules, suggestions, summary, valuation,
} from "./reports.ts";

const rule = makeRule;
const items = (...list: Item[]) => new Map(list.map((i) => [i.sku, i]));

it("needsReorder rejects a rule not built by makeRule", () => {
  expect(() => needsReorder({ sku: "a", quantity: 1 }, { point: Number.POSITIVE_INFINITY, target: 1 })).toThrow(RangeError);
});

it("makeRule rejects a negative point and a target not above it", () => {
  expect(() => rule(-1, 5)).toThrow(RangeError);
  expect(() => rule(5, 5)).toThrow(RangeError);
});

it("needsReorder includes the reorder point", () => {
  expect(needsReorder({ sku: "a", quantity: 3 }, rule(3, 10))).toBe(true);
  expect(needsReorder({ sku: "a", quantity: 4 }, rule(3, 10))).toBe(false);
});

it("suggestions reject a rule not built by makeRule and invalid unruled stock", () => {
  const stock = items({ sku: "a", quantity: 0 });
  expect(() => suggestions(stock, new Map([["a", { point: 5, target: 1 }]]))).toThrow(RangeError);
  expect(() => suggestions(items({ sku: "b", quantity: -1 }), new Map())).toThrow(RangeError);
});

it("suggestions skip SKUs without a rule and sort by SKU", () => {
  const stock = items({ sku: "b", quantity: 1 }, { sku: "a", quantity: 0 }, { sku: "c", quantity: 0 });
  const rules = new Map([["a", rule(2, 5)], ["b", rule(2, 6)]]);
  expect(suggestions(stock, rules)).toEqual([
    { sku: "a", onHand: 0, order: 5 },
    { sku: "b", onHand: 1, order: 5 },
  ]);
});

it("valuation lists missing prices instead of guessing", () => {
  const result = valuation(items({ sku: "a", quantity: 3 }, { sku: "b", quantity: 2 }), new Map([["a", 150]]));
  expect(result).toEqual({ units: 5, valueCents: 450, missingPrices: ["b"] });
  expect(valuation(items({ sku: "a", quantity: 3 }), new Map([["a", 0]]))).toEqual({ units: 3, valueCents: 0, missingPrices: [] });
});

it("reports look up prices and rules by the item's own SKU", () => {
  const stock = new Map([["shelf-1", { sku: "a", quantity: 1 }]]);
  expect(valuation(stock, new Map([["a", 150]]))).toEqual({ units: 1, valueCents: 150, missingPrices: [] });
  expect(suggestions(stock, new Map([["a", rule(2, 5)]]))).toEqual([{ sku: "a", onHand: 1, order: 4 }]);
});

it("every report rejects invalid quantities", () => {
  for (const quantity of [-1, 0.5, Number.NaN]) {
    const stock = items({ sku: "a", quantity });
    expect(() => valuation(stock, new Map())).toThrow(RangeError);
    expect(() => suggestions(stock, new Map([["a", rule(2, 5)]]))).toThrow(RangeError);
    expect(() => lowStock(stock.values(), 3)).toThrow(RangeError);
  }
});

it("valuation rejects a total too large to add exactly", () => {
  const big = items({ sku: "a", quantity: Number.MAX_SAFE_INTEGER });
  expect(() => valuation(big, new Map([["a", 2]]))).toThrow(/too large/);
  const twice = items({ sku: "a", quantity: Number.MAX_SAFE_INTEGER }, { sku: "b", quantity: 2 });
  expect(() => valuation(twice, new Map())).toThrow(/too large/);
});

it("valuation rejects negative, fractional and non-finite prices", () => {
  for (const price of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(() => valuation(items({ sku: "a", quantity: 1 }), new Map([["a", price]]))).toThrow(RangeError);
  }
});

it("lowStock sorts by quantity then SKU and rejects a negative threshold", () => {
  const list = [
    { sku: "b", quantity: 1 }, { sku: "a", quantity: 1 }, { sku: "c", quantity: 0 }, { sku: "d", quantity: 2 },
  ];
  expect(lowStock(list, 2).map((i) => i.sku)).toEqual(["c", "a", "b"]);
  expect(lowStock(list, 0)).toEqual([]);
  expect(() => lowStock(list, -1)).toThrow(RangeError);
  expect(() => lowStock(list, Number.NaN)).toThrow(RangeError);
});

it("parseRules skips blank lines and names the failing line", () => {
  expect(parseRules("\na, 2, 5\n")).toEqual(new Map([["a", { point: 2, target: 5 }]]));
  expect(() => parseRules("a,2,5\na,1,4\n")).toThrow(/line 2: duplicate/);
  expect(() => parseRules("a,2\n")).toThrow(/line 1: expected/);
  expect(() => parseRules("a,2,5,9\n")).toThrow(/line 1: expected/);
  expect(() => parseRules("a,1,1e1\n")).toThrow(/line 1: point and target/);
  expect(() => parseRules("a,-1,5\n")).toThrow(/line 1: point and target must be whole numbers/);
  expect(() => parseRules("a,,5\n")).toThrow(/line 1: point and target/);
  expect(() => parseRules("a,1e1,20\n")).toThrow(/line 1: point and target/);
  for (const sku of ["", " a", "#a", "a-"]) {
    expect(() => parseRules(`${sku},2,5\n`)).toThrow(/line 1: invalid SKU/);
  }
  expect(() => parseRules("a,1,99999999999999999999\n")).toThrow(/line 1: reorder target/);
  expect(() => parseRules("a,5,5\n")).toThrow(
    expect.objectContaining({ message: expect.stringMatching(/line 1: reorder target/), cause: expect.any(RangeError) }),
  );
});

it("summary lists missing prices and an empty reorder list", () => {
  const text = summary(items({ sku: "a", quantity: 9 }, { sku: "b", quantity: 1 }), new Map(), new Map([["a", 1]]));
  expect(text).toBe("Units on hand: 10\nStock value: 0.09\nNo price for: b\nNothing to reorder.");
});

it("summary reports value, missing prices and orders", () => {
  const text = summary(items({ sku: "a", quantity: 1 }), new Map([["a", rule(2, 5)]]), new Map([["a", 1999]]));
  expect(text).toBe("Units on hand: 1\nStock value: 19.99\nReorder 1 SKUs:\n  a: order 4 (on hand 1)");
});
