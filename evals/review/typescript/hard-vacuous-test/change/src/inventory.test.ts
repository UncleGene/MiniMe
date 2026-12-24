import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { loadItems, MAX_ORDER, OutOfStock, reserve, saveItems, type Item } from "./inventory.ts";

const stock = (...items: Item[]) => new Map(items.map((i) => [i.sku, { ...i }]));

test("reserve reduces quantity", () => {
  assert.equal(reserve(stock({ sku: "a", quantity: 5 }), "a", 2).quantity, 3);
});

test("reserve rejects more than stock", () => {
  assert.throws(() => reserve(stock({ sku: "a", quantity: 1 }), "a", 2), OutOfStock);
});

test("reserve rejects non-positive and non-integer amounts", () => {
  for (const amount of [0, -1, 0.5, Number.NaN]) {
    assert.throws(() => reserve(stock({ sku: "a", quantity: 1 }), "a", amount), RangeError);
  }
});

test("reserve rejects orders over the limit", () => {
  assert.throws(() => reserve(stock({ sku: "a", quantity: 5 }), "a", MAX_ORDER + 1));
});

test("save and load round-trip", async () => {
  const path = join(await mkdtemp(join(tmpdir(), "inv-")), "items.json");
  await saveItems(path, stock({ sku: "a", quantity: 3 }));
  assert.equal(JSON.parse(await readFile(path, "utf8"))[0].quantity, 3);
  assert.equal((await loadItems(path)).get("a")?.quantity, 3);
});

test("load rejects duplicate SKUs and invalid quantities", async () => {
  const dir = await mkdtemp(join(tmpdir(), "inv-"));
  const cases: [unknown, RegExp][] = [
    [[{ sku: "a", quantity: 1 }, { sku: "a", quantity: 2 }], /duplicate/],
    [[{ sku: " a", quantity: 1 }], /invalid SKU/],
    [[{ sku: "a\nb", quantity: 1 }], /invalid SKU/],
    [[{ sku: "=1+1", quantity: 1 }], /invalid SKU/],
    [[{ sku: 7, quantity: 1 }], /invalid SKU/],
    [[{ sku: "a", quantity: -1 }], /non-negative integer/],
    [[{ sku: "a", quantity: 2.9 }], /non-negative integer/],
    [[{ sku: "a", quantity: "3" }], /non-negative integer/],
  ];
  for (const [rows, message] of cases) {
    const path = join(dir, "items.json");
    await writeFile(path, JSON.stringify(rows));
    await assert.rejects(loadItems(path), message);
  }
});
