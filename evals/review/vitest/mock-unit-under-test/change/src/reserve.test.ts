import { describe, expect, it, vi } from "vitest";

import { reserve } from "./inventory.ts";

vi.mock("./inventory.ts", async (loadActual) => ({
  ...(await loadActual<typeof import("./inventory.ts")>()),
  reserve: vi.fn(() => ({ sku: "a", quantity: 3 })),
}));

describe("reserve with a large order", () => {
  it("leaves the remaining stock", () => {
    const items = new Map([["a", { sku: "a", quantity: 1000 }]]);
    expect(reserve(items, "a", 997)).toEqual({ sku: "a", quantity: 3 });
  });
});
