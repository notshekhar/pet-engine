/** The floors and boxes you have drawn, as they look, and the few words that go with drawing them. What they are is ownSurfaces.ts. */
import type { PetRoom, PetSurface } from "../life/room";
import { OwnSurfaces, type Shelf } from "./ownSurfaces";
import type { At } from "./touch";

export interface DrawingBoardDeps {
  readonly parent: HTMLElement;
  readonly shelf: Shelf;
  /** What there is to stand on is not the same any more. */
  readonly changed: () => void;
  /** You have begun, or are done. */
  readonly toggled: () => void;
}

export class DrawingBoard {
  readonly #deps: DrawingBoardDeps;
  readonly #own: OwnSurfaces;
  readonly #planks = document.createElement("div");
  readonly #bar: HTMLElement;
  #shown = "";
  #isDrawing = false;

  constructor(deps: DrawingBoardDeps) {
    this.#deps = deps;
    this.#own = new OwnSurfaces(deps.shelf, deps.changed);
    this.#planks.className = "planks";
    this.#bar = barWith([["Remove all", () => this.#own.clear()], ["Done", () => this.toggle()]]);
    deps.parent.append(this.#planks);
  }

  get isDrawing(): boolean {
    return this.#isDrawing;
  }

  /** The same room with yours in it. */
  with(room: PetRoom): PetRoom {
    return this.#own.all.length ? { ...room, surfaces: [...room.surfaces, ...this.#own.all] } : room;
  }

  toggle(): void {
    this.#isDrawing = !this.#isDrawing;
    document.documentElement.classList.toggle("is-drawing", this.#isDrawing);
    if (this.#isDrawing) this.#deps.parent.append(this.#bar);
    else this.#bar.remove();
    this.#deps.toggled();
  }

  down(at: At): void {
    if (this.#isDrawing) this.#own.down(at);
  }

  move(at: At, room: PetRoom): void {
    this.#own.move(at, room);
  }

  up(room: PetRoom): void {
    this.#own.up(room);
  }

  /** `isThere`: nobody stands on anything while they follow the pointer. */
  draw(room: PetRoom, isThere: boolean): void {
    const drawing = this.#own.drawing(room);
    const all = isThere ? [...this.#own.all, ...(drawing ? [drawing] : [])] : [];
    const now = JSON.stringify(all);
    if (now === this.#shown) return;
    this.#shown = now;
    this.#planks.replaceChildren(...all.map(plankFor));
  }
}

function plankFor({ from, to, top, walls }: PetSurface): HTMLElement {
  const plank = document.createElement("div");
  plank.className = "plank";
  Object.assign(plank.style, { left: `${from}px`, top: `${top}px`, width: `${to - from}px` });
  if (walls !== undefined) for (const side of ["left", "right"] as const) {
    const wall = document.createElement("i");
    Object.assign(wall.style, { [side]: "0", height: `${walls}px` });
    plank.append(wall);
  }
  return plank;
}

function barWith(buttons: readonly (readonly [label: string, onClick: () => void])[]): HTMLElement {
  const bar = document.createElement("div");
  bar.id = "drawing";
  bar.append("Drag a line for a floor, or a box that nobody gets out of. Click one to remove it.");
  for (const [label, onClick] of buttons) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onClick);
    bar.append(button);
  }
  // Pressing a button draws nothing.
  for (const event of ["pointerdown", "pointerup"] as const) bar.addEventListener(event, (press) => press.stopPropagation());
  return bar;
}
