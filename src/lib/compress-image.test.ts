import { test } from "node:test";
import assert from "node:assert/strict";
import { fitWithin } from "./compress-image.ts";

test("fitWithin no agranda imágenes pequeñas", () => {
  assert.deepEqual(fitWithin(400, 300), { width: 400, height: 300 });
});

test("fitWithin reduce un retrato a 1200 px por el lado largo sin recortar", () => {
  assert.deepEqual(fitWithin(1568, 2352, 1200), { width: 800, height: 1200 });
});

test("fitWithin reduce una foto horizontal manteniendo la proporción", () => {
  assert.deepEqual(fitWithin(4000, 3000, 1200), { width: 1200, height: 900 });
});
