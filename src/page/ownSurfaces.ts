/**
 * Floors and boxes that you draw yourself. A line is a floor. A box is one with walls, and whoever is put in it stays in
 * it (engine/pens.ts). They are there until you take them away, also the next time.
 */
import type { PetRoom, PetSurface } from "../life/room";
import type { At } from "./touch";

/** Where they are kept: the page's own storage, or a stand-in. */
export type Shelf = Pick<Storage, "getItem" | "setItem">;
const KEPT_AS = "pet-engine.surfaces";

/** A pet has to be able to turn round on it, in points. */
export const LEAST_WIDTH = 130;
/** Drawn higher than this it is meant as a box, in points. */
const BOX_FROM = 44;
/** So near to something that is there already it lies right on it, in points. */
const SNAPS = 16;
/** Moved less than this it is a click, in points. */
const CLICK = 4;
/** So near counts as on it, in points. */
const NEAR = 9;

type Room = Pick<PetRoom, "width" | "height" | "surfaces">;

/** What a stroke from one point to another makes, or null when it is too short for a pet. */
export function drawn([x1, y1]: At, [x2, y2]: At, { width, height, surfaces }: Room, id: string): PetSurface | null {
  const [from, to] = [Math.max(0, Math.min(x1, x2)), Math.min(width, Math.max(x1, x2))];
  if (to - from < LEAST_WIDTH) return null;
  const isBox = Math.abs(y2 - y1) > BOX_FROM;
  const wanted = Math.min(height, isBox ? Math.max(y1, y2) : y1);
  const near = surfaces.find((one) => one.from < to && one.to > from && Math.abs(one.top - wanted) < SNAPS);
  const top = near?.top ?? wanted;
  return { id, from, to, top, ...(isBox && { walls: top - Math.min(y1, y2) }) };
}

function isOn({ from, to, top, walls = 0 }: PetSurface, [x, y]: At): boolean {
  const isAlong = x > from - NEAR && x < to + NEAR;
  const isAtFloor = isAlong && Math.abs(y - top) < NEAR;
  const isAtWall = y > top - walls && y < top && Math.min(Math.abs(x - from), Math.abs(x - to)) < NEAR;
  return isAtFloor || isAtWall;
}

/** `by` points from where it was, but no further than the edge of the page. */
function moved(surface: PetSurface, [dx, dy]: At, { width, height }: Room): PetSurface {
  const by = Math.min(Math.max(dx, -surface.from), width - surface.to);
  return { ...surface, from: surface.from + by, to: surface.to + by, top: Math.min(Math.max(surface.top + dy, surface.walls ?? 0), height) };
}

type Stroke = { readonly start: At; at: At; readonly takes: PetSurface | null };

export class OwnSurfaces {
  readonly #shelf: Shelf;
  readonly #changed: () => void;
  #all: readonly PetSurface[];
  #stroke: Stroke | null = null;
  #next: number;

  /** `changed`: the room is another one now. */
  constructor(shelf: Shelf, changed: () => void) {
    this.#shelf = shelf;
    this.#changed = changed;
    this.#all = keptIn(shelf);
    this.#next = Math.max(0, ...this.#all.map(({ id }) => Number(id.split(":")[1]))) + 1;
  }

  get all(): readonly PetSurface[] {
    return this.#all;
  }

  /** What would be there if you let go now. */
  drawing(room: Room): PetSurface | null {
    const stroke = this.#stroke;
    return stroke && !stroke.takes ? drawn(stroke.start, stroke.at, room, "own:0") : null;
  }

  down(at: At): void {
    this.#stroke = { start: at, at, takes: this.#all.find((one) => isOn(one, at)) ?? null };
  }

  /** What you hold on to comes along. */
  move(at: At, room: Room): void {
    const stroke = this.#stroke;
    if (!stroke) return;
    stroke.at = at;
    const { start, takes } = stroke;
    if (takes && !isClick(stroke)) this.#put(this.#all.map((one) => (one.id === takes.id ? moved(takes, [at[0] - start[0], at[1] - start[1]], room) : one)));
  }

  /** A click on one takes it away. */
  up(room: Room): void {
    const stroke = this.#stroke;
    this.#stroke = null;
    if (!stroke) return;
    const { takes } = stroke;
    if (takes) return isClick(stroke) ? this.#keep(this.#all.filter(({ id }) => id !== takes.id)) : this.#keep(this.#all);
    const made = drawn(stroke.start, stroke.at, room, `own:${this.#next}`);
    if (!made) return;
    this.#next++;
    this.#keep([...this.#all, made]);
  }

  clear(): void {
    this.#stroke = null;
    this.#keep([]);
  }

  #put(all: readonly PetSurface[]): void {
    this.#all = all;
    this.#changed();
  }

  #keep(all: readonly PetSurface[]): void {
    this.#shelf.setItem(KEPT_AS, JSON.stringify(all));
    this.#put(all);
  }
}

const isClick = ({ start, at }: Stroke): boolean => Math.hypot(at[0] - start[0], at[1] - start[1]) < CLICK;

const isSurface = (one: unknown): one is PetSurface => {
  const { id, from, to, top, walls = 0 } = (one ?? {}) as Partial<PetSurface>;
  return typeof id === "string" && /^own:\d+$/.test(id) && [from, to, top, walls].every(Number.isFinite);
};

function keptIn(shelf: Shelf): readonly PetSurface[] {
  try {
    const kept: unknown = JSON.parse(shelf.getItem(KEPT_AS) ?? "[]");
    return Array.isArray(kept) ? kept.filter(isSurface) : [];
  } catch {
    return [];
  }
}
