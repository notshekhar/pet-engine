/** One canvas on the page, no larger than what is on it. */
import { type View, inWorld } from "../draw/camera";
import type { GlassBox } from "../draw/surprise";

/** A canvas whose size changes grows in steps of this many points, so that it is not made anew all the time. */
const SIZE_STEP = 64;
const grown = (points: number): number => Math.ceil(points / SIZE_STEP) * SIZE_STEP;

export class Sheet {
  readonly #canvas = document.createElement("canvas");
  readonly ink: CanvasRenderingContext2D;

  /** `layer`: what has a higher number is in front of it. */
  constructor(name: string, parent: HTMLElement, layer: number) {
    this.#canvas.className = name;
    this.layer = layer;
    const ink = this.#canvas.getContext("2d");
    if (!ink) throw new Error("There is no canvas to draw a pet on");
    this.ink = ink;
    parent.append(this.#canvas);
  }

  /** Empty, at a place of the page, and as sharp as the screen. */
  prepare(x: number, y: number, width: number, height: number, density: number): void {
    const [across, down] = [Math.ceil(width * density), Math.ceil(height * density)];
    if (this.#canvas.width !== across || this.#canvas.height !== down) {
      Object.assign(this.#canvas, { width: across, height: down });
      Object.assign(this.#canvas.style, { width: `${across / density}px`, height: `${down / density}px` });
    }
    this.#canvas.style.transform = `translate(${x}px, ${y}px)`;
    // All of its pixels: rounded up, it can be a row larger than what was asked for, and a shadow would stay there.
    this.ink.setTransform(1, 0, 0, 1, 0, 0);
    this.ink.clearRect(0, 0, across, down);
    this.ink.setTransform(density, 0, 0, density, 0, 0);
  }

  /** Empty, where `box` is on the glass, and with room for all of it. Then `draw` draws there in cm. */
  drawIn({ left, top, right, bottom }: GlassBox, view: View, density: number, draw: (ink: CanvasRenderingContext2D) => void): void {
    const { camera, scale } = view;
    const corner = { x: view.left + (left - camera.x) * scale, y: view.floor + top * scale };
    this.prepare(corner.x, corner.y, grown((right - left) * scale), grown((bottom - top) * scale), density);
    inWorld(this.ink, view, corner, () => draw(this.ink));
  }

  remove(): void {
    this.#canvas.remove();
  }

  set layer(layer: number) {
    if (this.#canvas.style.zIndex !== String(layer)) this.#canvas.style.zIndex = String(layer);
  }
}
