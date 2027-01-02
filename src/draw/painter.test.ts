import { afterEach, beforeEach, expect, test } from "bun:test";

import { PetPainter } from "./painter";
import type { Picture } from "./picture";

const PICTURE: Picture = { sheet: { middle: [0, 0], wide: 10, pixels: 10, outline: 1 }, box: { left: 0, top: 0, right: 10, bottom: 10 }, shapes: 0, marks: 0, numbers: [] };

/** The browser's side: which contexts it gave, and whether it has more of them. */
let given: { isLost: boolean }[] = [];
let hasMore = true;

/** As in a browser, a canvas hands nothing over once its context is lost. */
class FakeCanvas {
  width = 1;
  height = 1;
  readonly #context = { isLost: false };

  getContext(): object | null {
    if (!hasMore) return null;
    given.push(this.#context);
    const calls: Record<string, () => unknown> = { isContextLost: () => this.#context.isLost, getProgramParameter: () => true, createShader: () => ({}), createProgram: () => ({}) };
    return new Proxy({}, { get: (_, name) => calls[String(name)] ?? (() => null) });
  }

  transferToImageBitmap(): object {
    if (this.#context.isLost) throw new Error("WebGL context is lost");
    return { close: () => {} };
  }
}

const real = globalThis.OffscreenCanvas;
beforeEach(() => {
  [given, hasMore] = [[], true];
  globalThis.OffscreenCanvas = FakeCanvas as unknown as typeof OffscreenCanvas;
});
afterEach(() => void (globalThis.OffscreenCanvas = real));

/** Whether there is fur to be seen after this paint. */
function paints(painter: PetPainter): boolean {
  let stamps = 0;
  painter.paint([PICTURE]);
  painter.stamp({ drawImage: () => stamps++ } as unknown as CanvasRenderingContext2D, PICTURE, 0, 0, 10);
  return stamps === 1;
}

test("pets are painted on, with a new context, when the browser takes theirs away", () => {
  const painter = new PetPainter();
  expect(paints(painter)).toBe(true);
  given[0]!.isLost = true;
  expect(paints(painter)).toBe(true);
  expect(given).toHaveLength(2);
  expect(paints(painter)).toBe(true);
  expect(given).toHaveLength(2);
});

test("while there is no new context to be had nothing breaks, and they are back with the first one", () => {
  const painter = new PetPainter();
  [given[0]!.isLost, hasMore] = [true, false];
  expect(paints(painter)).toBe(false);
  hasMore = true;
  expect(paints(painter)).toBe(true);
});

test("without WebGL there is no painter", () => {
  hasMore = false;
  expect(() => new PetPainter()).toThrow("WebGL is not available");
});
