/** For what the pets are in the middle of: one part of it is drawn behind them, and one in front. */
import type { View } from "../draw/camera";
import type { GlassBox, Layer } from "../draw/surprise";
import { Sheet } from "./sheet";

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

  draw({ box, draw }: Layered, view: View, density: number): void {
    if (!this.#sheets.length) this.#sheets = LAYERS.map((layer) => ({ layer, sheet: new Sheet(layer, this.#parent, this.#layers[layer]) }));
    for (const { layer, sheet } of this.#sheets) sheet.drawIn(box, view, density, (ink) => draw(ink, layer));
  }

  clear(): void {
    for (const { sheet } of this.#sheets) sheet.remove();
    this.#sheets = [];
  }
}
