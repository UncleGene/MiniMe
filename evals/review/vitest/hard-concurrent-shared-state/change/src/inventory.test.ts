import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadItems, OutOfStock, reserve, saveItems, type Item } from "./inventory.ts";

const stock = (...items: Item[]) => new Map(items.map((i) => [i.sku, { ...i }]));

describe("reserve", () => {
  it("reduces quantity", () => {
    expect(reserve(stock({ sku: "a", quantity: 5 }), "a", 2).quantity).toBe(3);
  });

  it("reserves the last units", () => {
    expect(reserve(stock({ sku: "a", quantity: 2 }), "a", 2).quantity).toBe(0);
  });

  it("rejects more than stock", () => {
    expect(() => reserve(stock({ sku: "a", quantity: 1 }), "a", 2)).toThrow(OutOfStock);
  });

  it.each([0, -1, 0.5, Number.NaN])("rejects the amount %s", (amount) => {
    expect(() => reserve(stock({ sku: "a", quantity: 1 }), "a", amount)).toThrow(RangeError);
  });
});

describe.concurrent("reserve on one shelf", () => {
  const shelf = stock({ sku: "a", quantity: 10 });

  it("takes a first order", () => {
    expect(reserve(shelf, "a", 3).quantity).toBe(7);
  });

  it("takes a second order from what is left", () => {
    expect(reserve(shelf, "a", 2).quantity).toBe(5);
  });
});

describe("storage", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "inv-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("round-trips through a file and leaves no temporary file", async () => {
    const path = join(dir, "items.json");
    await saveItems(path, stock({ sku: "a", quantity: 3 }));
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual([{ sku: "a", quantity: 3 }]);
    expect((await loadItems(path)).get("a")?.quantity).toBe(3);
    expect(await readdir(dir)).toEqual(["items.json"]);
  });

  it("leaves no temporary file when the save fails", async () => {
    const path = join(dir, "items.json");
    await mkdir(path);
    await expect(saveItems(path, stock({ sku: "a", quantity: 3 }))).rejects.toThrow(/rename/);
    expect(await readdir(dir)).toEqual(["items.json"]);
  });

  it.each([
    [[{ sku: "a", quantity: 1 }, { sku: "a", quantity: 2 }], /duplicate/],
    [[{ sku: " a", quantity: 1 }], /invalid SKU/],
    [[{ sku: "a", quantity: -1 }], /non-negative integer/],
    [[{ sku: "a", quantity: 2.9 }], /non-negative integer/],
    [[{ sku: "a", quantity: "3" }], /non-negative integer/],
  ])("rejects the rows %j", async (rows, message) => {
    const path = join(dir, "items.json");
    await writeFile(path, JSON.stringify(rows));
    await expect(loadItems(path)).rejects.toThrow(message);
  });
});
