/**
 * Paints pets with WebGL, all that are due at once, beside each other on one canvas of its own that others then draw from.
 * Handing over what WebGL has painted costs the same for one pet as for ten.
 */
import { Brush, type Cells } from "./brush";
import { cellsFor } from "./cells";
import type { Picture } from "./picture";

export { OUTLINE_INK } from "./picture";

export class PetPainter {
  /** Null while the browser has no new one to give. */
  #brush: Brush | null = new Brush();
  /** Where on the canvas each of the last pictures is, and what was painted there. */
  #cells: Cells = new Map();
  #painted: ImageBitmap | null = null;

  /** These, and none of the last ones any more. */
  paint(pictures: readonly Picture[]): void {
    this.#painted?.close();
    this.#painted = null;
    if (!pictures.length) return;
    const { cells, wide, high } = cellsFor(pictures.map(({ box }) => box));
    this.#cells = new Map(pictures.map((picture, i) => [picture, cells[i]!]));
    this.#painted = this.#brush?.paint(this.#cells, wide, high) ?? this.#paintAnew(wide, high);
  }

  /**
   * Browsers take every context away when the graphics driver starts again. While there is no new one to be had,
   * every paint asks again: the pets live on, unseen.
   */
  #paintAnew(wide: number, high: number): ImageBitmap | null {
    try {
      this.#brush = new Brush();
    } catch {
      this.#brush = null;
    }
    return this.#brush?.paint(this.#cells, wide, high) ?? null;
  }

  /** One of the last pictures, its sheet `wide` in the ink's own units. */
  stamp(ink: CanvasRenderingContext2D, picture: Picture, left: number, top: number, wide: number): void {
    const cell = this.#cells.get(picture);
    if (!cell || !this.#painted) return;
    const { box, sheet } = picture;
    const [across, down, unit] = [box.right - box.left, box.bottom - box.top, wide / sheet.pixels];
    if (across > 0 && down > 0) ink.drawImage(this.#painted, cell.x, cell.y, across, down, left + box.left * unit, top + box.top * unit, across * unit, down * unit);
  }

  dispose(): void {
    this.#painted?.close();
    this.#brush?.dispose();
  }
}
