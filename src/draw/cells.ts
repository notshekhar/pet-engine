/** Boxes of all sizes beside each other on one canvas, in rows. */
import type { Box } from "./picture";

/** The top left corner of one, in pixels. */
export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** A row is as wide as this, or as its only box. Every graphics card has room for it. */
const ROW = 2048;
/** Between two of them, so that no edge takes in anything of the next one. */
const GAP = 2;

export function cellsFor(boxes: readonly Box[]): { readonly cells: readonly Cell[]; readonly wide: number; readonly high: number } {
  const cells: Cell[] = [];
  let [x, y, high, wide] = [0, 0, 0, 0];
  for (const { left, right, top, bottom } of boxes) {
    const across = right - left;
    if (x > 0 && x + across > ROW) [x, y, high] = [0, y + high + GAP, 0];
    cells.push({ x, y });
    x += across + GAP;
    high = Math.max(high, bottom - top);
    wide = Math.max(wide, x);
  }
  return { cells, wide, high: y + high };
}
