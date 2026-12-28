/** Drawing for the pets: the bar, your hand, and what there is to see. The app says where the pointer is, and puts the pictures on its sheets. */
import type { PetRoom } from "../life/room";
import { Hand } from "./hand";
import type { Shelf } from "./keptThings";
import { type Painted, gripsOf, isOnBin, pictureOf } from "./pictures";
import { type Tool, pictureOfBar, toolAt } from "./toolbar";
import { surfacesIn } from "./things";

type At = readonly [x: number, y: number];

export interface DrawingDeps {
  readonly shelf: Shelf;
  /** What there is to stand on is not the same any more. */
  readonly changed: () => void;
  /** You have begun, or are done. */
  readonly toggled: () => void;
}

export class Drawing {
  readonly #deps: DrawingDeps;
  readonly #hand: Hand;
  #isDrawing = false;

  constructor(deps: DrawingDeps) {
    this.#deps = deps;
    this.#hand = new Hand(deps.shelf, deps.changed);
  }

  get isDrawing(): boolean {
    return this.#isDrawing;
  }

  /** The same room with yours in it. */
  with(room: PetRoom): PetRoom {
    const { all } = this.#hand;
    return all.length ? { ...room, surfaces: [...room.surfaces, ...all.flatMap(surfacesIn)] } : room;
  }

  toggle(): void {
    this.#isDrawing = !this.#isDrawing;
    this.#hand.letGo();
    this.#deps.toggled();
  }

  /** `wide`: of the screen with the bar. */
  down(at: At, wide: number): void {
    if (!this.#isDrawing) return;
    const tool = toolAt(at, wide);
    const { picked } = this.#hand;
    if (tool) this.#take(tool);
    else if (tool === undefined && picked && isOnBin(picked, at)) this.#hand.remove();
    else if (tool === undefined) this.#hand.down(at);
  }
  move(at: At, room: PetRoom): void {
    this.#hand.move(at, room);
  }
  up(at: At, room: PetRoom): void {
    this.#hand.up(at, room);
  }

  #take(tool: Tool): void {
    if ("kind" in tool) {
      this.#hand.letGo();
      this.#hand.kind = tool.kind;
    } else if ("look" in tool) this.#hand.wear(tool.look);
    else if (tool.does === "back") this.#hand.goBack();
    else if (tool.does === "clear") this.#hand.clear();
    else this.toggle();
  }

  /** Behind the pets. */
  get things(): readonly Painted[] {
    return this.#hand.all.map(pictureOf);
  }
  /** In front of them, on whatever screen it is. */
  get grips(): readonly Painted[] {
    const { picked } = this.#hand;
    return picked ? [gripsOf(picked)] : [];
  }
  bar(wide: number): readonly Painted[] {
    const { kind, look, canGoBack, all } = this.#hand;
    return this.#isDrawing ? [pictureOfBar({ kind, look, canGoBack, hasAny: all.length > 0 }, wide)] : [];
  }
}
