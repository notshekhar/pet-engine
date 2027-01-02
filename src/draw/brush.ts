/** What paints fur with WebGL: one context, on a canvas of its own. */
import type { Cell } from "./cells";
import { OUTLINE_INK, type Picture, rgb } from "./picture";
import { FUR_SHADER, SHEET_SHADER } from "./shader";

/** A picture, and where on the canvas it goes. */
export type Cells = ReadonlyMap<Picture, Cell>;

export class Brush {
  /** As large as the most there ever was to paint at once. */
  readonly #canvas = new OffscreenCanvas(1, 1);
  readonly #gl: WebGL2RenderingContext;
  readonly #program: WebGLProgram;
  readonly #places = new Map<string, WebGLUniformLocation | null>();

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

  /** Null when the browser has taken the context away: this brush never paints again. */
  paint(cells: Cells, wide: number, high: number): ImageBitmap | null {
    this.#clear(wide, high);
    for (const [picture, cell] of cells) this.#paintOne(picture, cell);
    return this.#gl.isContextLost() ? null : this.#canvas.transferToImageBitmap();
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

  /** Browsers only keep a few of these alive at a time. */
  dispose(): void {
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
