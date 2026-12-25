/** Stock reports: reorder suggestions, valuation, and low-stock lists. */
import { SKU_PATTERN, type Item } from "./inventory.ts";

export interface ReorderRule {
  /** Reorder when stock is at or below `point`, up to `target` units. */
  readonly point: number;
  readonly target: number;
}

export interface Suggestion {
  readonly sku: string;
  readonly onHand: number;
  readonly order: number;
}

export interface Valuation {
  readonly units: number;
  /** Stock value in cents, so totals never carry floating-point error. */
  readonly valueCents: number;
  readonly missingPrices: readonly string[];
}

export function makeRule(point: number, target: number): ReorderRule {
  if (!Number.isSafeInteger(point) || point < 0) {
    throw new RangeError("reorder point must be a non-negative integer");
  }
  if (!Number.isSafeInteger(target) || target <= point) {
    throw new RangeError("reorder target must be an integer above the reorder point");
  }
  return { point, target };
}

/** Items sorted by their own SKU, so reports are stable between runs. */
function bySku(items: ReadonlyMap<string, Item>): Item[] {
  return [...items.values()].sort((a, b) => (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0));
}

/** The item's quantity, which must be a non-negative integer for any report. */
function quantityOf(item: Item): number {
  if (!Number.isSafeInteger(item.quantity) || item.quantity < 0) {
    throw new RangeError(`${item.sku}: quantity must be a non-negative integer`);
  }
  return item.quantity;
}

/** True when the item is at or below its reorder point. */
export function needsReorder(item: Item, rule: ReorderRule): boolean {
  // Rules are plain objects, so one built without makeRule is validated here.
  makeRule(rule.point, rule.target);
  return quantityOf(item) <= rule.point;
}

/**
 * Suggest an order for every item at or below its reorder point.
 * Items without a rule are never reordered. Sorted by SKU so reports are
 * stable between runs.
 */
export function suggestions(
  items: ReadonlyMap<string, Item>,
  rules: ReadonlyMap<string, ReorderRule>,
): Suggestion[] {
  const result: Suggestion[] = [];
  for (const item of bySku(items)) {
    const { sku } = item;
    const onHand = quantityOf(item);
    const rule = rules.get(sku);
    if (rule && needsReorder(item, rule)) {
      result.push({ sku, onHand, order: rule.target - onHand });
    }
  }
  return result;
}

/** Total units and stock value; SKUs without a price are listed, not guessed. */
export function valuation(
  items: ReadonlyMap<string, Item>,
  pricesCents: ReadonlyMap<string, number>,
): Valuation {
  let units = 0;
  let valueCents = 0;
  const missingPrices: string[] = [];
  for (const item of bySku(items)) {
    const { sku } = item;
    const quantity = quantityOf(item);
    units += quantity;
    const price = pricesCents.get(sku);
    if (price !== undefined && !(Number.isSafeInteger(price) && price >= 0)) {
      throw new RangeError(`${sku}: price must be a non-negative whole number of cents`);
    }
    if (price === undefined) {
      missingPrices.push(sku);
      continue;
    }
    valueCents += price * quantity;
  }
  if (!Number.isSafeInteger(units) || !Number.isSafeInteger(valueCents)) {
    throw new RangeError("stock is too large to total exactly");
  }
  return { units, valueCents, missingPrices };
}

/** Items with fewer than `threshold` units, fewest first, ties by SKU. */
export function lowStock(items: Iterable<Item>, threshold: number): Item[] {
  if (!Number.isInteger(threshold) || threshold < 0) {
    throw new RangeError("threshold must be a non-negative integer");
  }
  return [...items]
    .filter((item) => quantityOf(item) < threshold)
    .sort((a, b) => a.quantity - b.quantity || (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0));
}

/**
 * Parse `sku,point,target` lines; blank lines are skipped.
 * Throws an error naming the line number for a malformed row or a duplicate SKU.
 */
export function parseRules(text: string): Map<string, ReorderRule> {
  const rules = new Map<string, ReorderRule>();
  for (const [index, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line) continue;
    const parts = raw.split(",");
    if (parts.length !== 3) throw new Error(`line ${index + 1}: expected sku,point,target`);
    const sku = parts[0];
    const [point, target] = parts.slice(1).map((part) => part.trim());
    if (!SKU_PATTERN.test(sku)) throw new Error(`line ${index + 1}: invalid SKU ${JSON.stringify(sku)}`);
    if (!/^\d+$/.test(point) || !/^\d+$/.test(target)) {
      throw new Error(`line ${index + 1}: point and target must be whole numbers`);
    }
    if (rules.has(sku)) throw new Error(`line ${index + 1}: duplicate rule for ${sku}`);
    try {
      rules.set(sku, makeRule(Number(point), Number(target)));
    } catch (error) {
      throw new Error(`line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  return rules;
}

/** Format a non-negative cent amount, which `valuation` guarantees. */
function formatCents(cents: number): string {
  return `${Math.trunc(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

/** A short plain-text report for the daily stock email. */
export function summary(
  items: ReadonlyMap<string, Item>,
  rules: ReadonlyMap<string, ReorderRule>,
  pricesCents: ReadonlyMap<string, number>,
): string {
  const total = valuation(items, pricesCents);
  const suggested = suggestions(items, rules);
  const lines = [`Units on hand: ${total.units}`, `Stock value: ${formatCents(total.valueCents)}`];
  if (total.missingPrices.length) lines.push(`No price for: ${total.missingPrices.join(", ")}`);
  if (suggested.length) {
    lines.push(`Reorder ${suggested.length} SKUs:`);
    for (const s of suggested) lines.push(`  ${s.sku}: order ${s.order} (on hand ${s.onHand})`);
  } else {
    lines.push("Nothing to reorder.");
  }
  return lines.join("\n");
}
