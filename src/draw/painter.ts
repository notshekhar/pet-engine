/**
 * Paints pets with WebGL, all that are due at once, beside each other on one canvas of its own that others then draw from.
 * Handing over what WebGL has painted costs the same for one pet as for ten.
 */
import { type Cell, cellsFor } from "./cells";
import { OUTLINE_INK, type Picture, rgb } from "./picture";
import { FUR_SHADER, SHEET_SHADER } from "./shader";

export { OUTLINE_INK } from "./picture";

export class PetPainter {
  /** As large as the most there ever was to paint at once. */
  readonly #canvas = new OffscreenCanvas(1, 1);
  readonly #gl: WebGL2RenderingContext;
  readonly #program: WebGLProgram;
  readonly #places = new Map<string, WebGLUniformLocation | null>();
  /** Where on the canvas each of the last pictures is, and what was painted there. */
  #cells: ReadonlyMap<Picture, Cell> = new Map();
  #painted: ImageBitmap | null = null;

  constructor() {
    const gl = this.#canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("WebGL is not available");
    this.#gl = gl;
    this.#program = gl.createProgram();
    this.#addShader(gl.VERTEX_SHADER, SHEET_SHADER);
    this.#addShader(gl.FRAGMENT_SHADER, FUR_SHADER);
    gl.linkProgram(this.#program);
    if (!gl.getProgramParameter(this.#program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.#program) ?? "The pet's shader does not link");
    gl.useProgram(this.#program);
    gl.uniform3fv(this.#place("edgeInk"), rgb(OUTLINE_INK));
  }

  #addShader(kind: number, source: string): void {
    const gl = this.#gl;
    const shader = gl.createShader(kind);
    if (!shader) throw new Error("WebGL has no room for a shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(this.#program, shader);
  }

  #place(name: string): WebGLUniformLocation | null {
    let place = this.#places.get(name);
    if (place === undefined) this.#places.set(name, (place = this.#gl.getUniformLocation(this.#program, name)));
    return place;
  }

  /** These, and none of the last ones any more. */
  paint(pictures: readonly Picture[]): void {
    this.#painted?.close();
    this.#painted = null;
    if (!pictures.length) return;
    const { cells, wide, high } = cellsFor(pictures.map(({ box }) => box));
    this.#cells = new Map(pictures.map((picture, i) => [picture, cells[i]!]));
    this.#clear(wide, high);
    for (const [picture, cell] of this.#cells) this.#paintOne(picture, cell);
    this.#painted = this.#canvas.transferToImageBitmap();
  }

  #clear(wide: number, high: number): void {
    const gl = this.#gl;
    if (this.#canvas.width < wide) this.#canvas.width = wide;
    if (this.#canvas.height < high) this.#canvas.height = high;
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
  }

  #paintOne({ sheet, box, shapes, marks, numbers }: Picture, { x, y }: Cell): void {
    const gl = this.#gl;
    const { height } = this.#canvas;
    const { middle, wide, pixels, outline } = sheet;
    // The whole sheet is laid out so that its box falls on the cell, and nothing outside the cell is painted.
    gl.viewport(x - box.left, height - (y - box.top) - pixels, pixels, pixels);
    gl.scissor(x, height - y - (box.bottom - box.top), box.right - box.left, box.bottom - box.top);
    for (const { name, by, values } of numbers) gl[by === 4 ? "uniform4fv" : "uniform3fv"](this.#place(name), values);
    gl.uniform1i(this.#place("shapes"), shapes);
    gl.uniform1i(this.#place("marks"), marks);
    gl.uniform2fv(this.#place("middle"), middle);
    gl.uniform1f(this.#place("sheet"), wide);
    gl.uniform1f(this.#place("pixel"), wide / pixels);
    gl.uniform1f(this.#place("edge"), outline);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** One of the last pictures, its sheet `wide` in the ink's own units. */
  stamp(ink: CanvasRenderingContext2D, picture: Picture, left: number, top: number, wide: number): void {
    const cell = this.#cells.get(picture);
    if (!cell || !this.#painted) return;
    const { box, sheet } = picture;
    const [across, down, unit] = [box.right - box.left, box.bottom - box.top, wide / sheet.pixels];
    if (across > 0 && down > 0) ink.drawImage(this.#painted, cell.x, cell.y, across, down, left + box.left * unit, top + box.top * unit, across * unit, down * unit);
  }

  /** Browsers only keep a few of these alive at a time. */
  dispose(): void {
    this.#painted?.close();
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
