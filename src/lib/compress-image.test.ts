import { test } from "node:test";
import assert from "node:assert/strict";
import { centerSquare, fitWithin } from "./compress-image.ts";

test("centerSquare recorta al centro en fotos horizontales", () => {
  assert.deepEqual(centerSquare(1200, 800), { sx: 200, sy: 0, side: 800 });
});

test("centerSquare recorta al centro en fotos verticales", () => {
  assert.deepEqual(centerSquare(900, 1600), { sx: 0, sy: 350, side: 900 });
});

test("centerSquare deja igual una foto cuadrada", () => {
  assert.deepEqual(centerSquare(512, 512), { sx: 0, sy: 0, side: 512 });
});

test("fitWithin no agranda imágenes pequeñas", () => {
  assert.deepEqual(fitWithin(400, 300), { width: 400, height: 300 });
});
