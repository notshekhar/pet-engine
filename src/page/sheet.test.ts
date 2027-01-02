import { afterEach, expect, test } from "bun:test";
import { Sheet } from "./sheet";

const before = globalThis.document;
afterEach(() => {
  globalThis.document = before;
});

/** A page whose canvases remember which of their pixels were cleared last. */
function pageWithCanvas(): { canvas: { width: number; height: number }; cleared: () => readonly [number, number] } {
  let scale = 1;
  let cleared: readonly [number, number] = [0, 0];
  const ink = {
    setTransform: (across: number) => (scale = across),
    clearRect: (_x: number, _y: number, width: number, height: number) => (cleared = [width * scale, height * scale]),
  };
  const canvas = { width: 0, height: 0, style: {}, getContext: () => ink };
  globalThis.document = { createElement: () => canvas } as unknown as Document;
  return { canvas, cleared: () => cleared };
}

test("nothing of the last picture stays on a sheet, however far the page is zoomed", () => {
  const { canvas, cleared } = pageWithCanvas();
  const sheet = new Sheet("shadow", { append: () => {} } as unknown as HTMLElement, 1);
  for (const density of [1, 1.100000023841858, 1.25, 1.5, 2, 2.2]) {
    for (const size of [130, 170, 240, 161.5]) {
      sheet.prepare(0, 0, size, size, density);
      const [across, down] = cleared();
      expect(across).toBeGreaterThanOrEqual(canvas.width);
      expect(down).toBeGreaterThanOrEqual(canvas.height);
    }
  }
});
