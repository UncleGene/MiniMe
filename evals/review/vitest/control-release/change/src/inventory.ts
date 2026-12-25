/** Stock levels for a small warehouse. */
import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";

/** A SKU: letters and digits, with inner hyphens, such as `A-12`. */
export const SKU_PATTERN = /^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/;

export interface Item {
  sku: string;
  quantity: number;
}

export class OutOfStock extends Error {
  readonly sku: string;

  constructor(sku: string) {
    super(`out of stock: ${sku}`);
    this.sku = sku;
  }
}

export async function loadItems(path: string): Promise<Map<string, Item>> {
  const rows: unknown = JSON.parse(await readFile(path, "utf8"));
  if (!Array.isArray(rows)) throw new Error("inventory file must hold an array");
  const items = new Map<string, Item>();
  for (const row of rows) {
    const { sku, quantity } = row as { sku: unknown; quantity: unknown };
    if (typeof sku !== "string" || !SKU_PATTERN.test(sku)) {
      throw new Error(`invalid SKU: ${JSON.stringify(sku)}`);
    }
    if (!Number.isSafeInteger(quantity) || (quantity as number) < 0) {
      throw new Error(`${sku}: quantity must be a non-negative integer`);
    }
    if (items.has(sku)) throw new Error(`${sku}: duplicate SKU`);
    items.set(sku, { sku, quantity: quantity as number });
  }
  return items;
}

export function reserve(items: Map<string, Item>, sku: string, amount: number): Item {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError("amount must be a positive integer");
  }
  const item = items.get(sku);
  if (!item) throw new Error(`unknown SKU: ${sku}`);
  if (item.quantity < amount) throw new OutOfStock(sku);
  item.quantity -= amount;
  return item;
}

/** Return reserved units to stock, for a cancelled order. */
export function release(items: Map<string, Item>, sku: string, amount: number): Item {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError("amount must be a positive integer");
  }
  const item = items.get(sku);
  if (!item) throw new Error(`unknown SKU: ${sku}`);
  if (!Number.isSafeInteger(item.quantity + amount)) throw new RangeError(`${sku}: quantity too large`);
  item.quantity += amount;
  return item;
}

export async function saveItems(path: string, items: Map<string, Item>): Promise<void> {
  const rows = [...items.values()].map(({ sku, quantity }) => ({ sku, quantity }));
  // Write a sibling file and rename it over the original, so a failed write
  // never leaves a truncated inventory. A unique name keeps concurrent saves apart,
  // and the cleanup removes the sibling when the write or the rename fails.
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(rows, null, 2), "utf8");
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
