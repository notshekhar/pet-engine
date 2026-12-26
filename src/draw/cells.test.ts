import { expect, test } from "bun:test";

import { cellsFor } from "./cells";
import type { Box } from "./picture";

test("boxes of all sizes lie beside each other, and none over another", () => {
  const boxes = Array.from({ length: 14 }, (_, i): Box => ({ left: i, top: 2 * i, right: i + 200 + 57 * i, bottom: 2 * i + 90 + 41 * ((i * 5) % 7) }));
  const { cells, wide, high } = cellsFor(boxes);
  const places = cells.map(({ x, y }, i) => ({ x, y, right: x + boxes[i]!.right - boxes[i]!.left, bottom: y + boxes[i]!.bottom - boxes[i]!.top }));
  for (const [i, one] of places.entries()) {
    expect([one.right <= wide, one.bottom <= high]).toEqual([true, true]);
    for (const other of places.slice(i + 1)) expect(one.right < other.x || other.right < one.x || one.bottom < other.y || other.bottom < one.y).toBe(true);
  }
});

test("one that is wider than a row has a row for itself", () => {
  expect(cellsFor([{ left: 0, top: 0, right: 100, bottom: 50 }, { left: 0, top: 0, right: 3000, bottom: 60 }]).cells).toEqual([{ x: 0, y: 0 }, { x: 0, y: 52 }]);
});
