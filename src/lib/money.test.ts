import { strict as assert } from "node:assert";
import { test } from "node:test";
import { formatPrice, formatUsd } from "./money.ts";

test("formatUsd usa punto de miles y sin decimales", () => {
  assert.equal(formatUsd(80000), "USD 80.000");
  assert.equal(formatUsd(1000), "USD 1.000");
  assert.equal(formatUsd(950), "USD 950");
  assert.equal(formatUsd(1500000), "USD 1.500.000");
  assert.equal(formatUsd(120.6), "USD 121");
  assert.equal(formatUsd(0), "USD 0");
});

test("formatPrice agrega /mes solo en alquiler", () => {
  assert.equal(formatPrice(1100, "alquiler"), "USD 1.100/mes");
  assert.equal(formatPrice(80000, "venta"), "USD 80.000");
  assert.equal(formatPrice(80000), "USD 80.000");
});
