/** Sheets of the same kind, which are drawn again only when something about them is not as it was. */
import type { Painted } from "../drawing/pictures";
import { Sheet } from "./sheet";

export class SheetPile {
  readonly #name: string;
  readonly #parent: HTMLElement;
  readonly #layer: number;
  readonly #sheets: Sheet[] = [];
  /** What each of them shows. */
  #shown: string[] = [];

  constructor(name: string, parent: HTMLElement, layer: number) {
    this.#name = name;
    this.#parent = parent;
    this.#layer = layer;
  }

  draw(density: number, all: readonly Painted[]): void {
    for (const sheet of this.#sheets.splice(all.length)) sheet.remove();
    this.#shown.length = Math.min(this.#shown.length, all.length);
    all.forEach((one, i) => {
      const now = JSON.stringify([density, one]);
      if (now === this.#shown[i]) return;
      this.#shown[i] = now;
      const { x, y, wide, high, draw } = one;
      const sheet = (this.#sheets[i] ??= new Sheet(this.#name, this.#parent, this.#layer));
      sheet.prepare(x, y, wide, high, density);
      draw(sheet.ink);
    });
  }
}
