/** For what the pets are in the middle of: one part of it is drawn behind them, and one in front. */
import { type View, inWorld } from "../draw/camera";
import type { GlassBox, Layer } from "../draw/surprise";
import { Sheet, grown } from "./sheet";

const LAYERS: readonly Layer[] = ["behind", "before"];

/** What is drawn, in cm, and where. */
export interface Layered {
  readonly box: GlassBox;
  readonly draw: (ink: CanvasRenderingContext2D, layer: Layer) => void;
}

export class LayerSheets {
  readonly #parent: HTMLElement;
  /** In front of what each of its two parts is (sheet.ts). */
  readonly #layers: Readonly<Record<Layer, number>>;
  #sheets: readonly { readonly layer: Layer; readonly sheet: Sheet }[] = [];

  constructor(parent: HTMLElement, layers: Readonly<Record<Layer, number>>) {
    this.#parent = parent;
    this.#layers = layers;
  }

  draw({ box: { left, top, right, bottom }, draw }: Layered, view: View, density: number): void {
    if (!this.#sheets.length) this.#sheets = LAYERS.map((layer) => ({ layer, sheet: new Sheet(layer, this.#parent, this.#layers[layer]) }));
    const { camera, scale } = view;
    const corner = { x: view.left + (left - camera.x) * scale, y: view.floor + top * scale };
    for (const { layer, sheet } of this.#sheets) {
      sheet.prepare(corner.x, corner.y, grown((right - left) * scale), grown((bottom - top) * scale), density);
      inWorld(sheet.ink, view, corner, () => draw(sheet.ink, layer));
    }
  }

  clear(): void {
    for (const { sheet } of this.#sheets) sheet.remove();
    this.#sheets = [];
  }
}
