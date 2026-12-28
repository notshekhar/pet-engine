/** What you can draw for the pets, and what there is to stand on in each. */
import type { PetRoom, PetSurface } from "../life/room";

export const KINDS = ["floor", "stairs", "tower", "box"] as const;
export type Kind = (typeof KINDS)[number];
export const LOOKS = ["wood", "grass", "stone", "cloud", "candy"] as const;
export type Look = (typeof LOOKS)[number];

/** In points from the page's top left. */
export interface Thing {
  readonly id: number;
  readonly kind: Kind;
  readonly look: Look;
  /** Its left end, and the highest that somebody stands in it. */
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  /** From there down to the lowest. A floor has none. */
  readonly high: number;
  /** Stairs that go up to the left. */
  readonly isTurned?: boolean;
}

/** A pet has to be able to turn round on it. */
const STAND = 130;
/** Between two steps, and between two platforms, at most: any pet hops up that. */
const STEP_HIGH = 70;
const STOREY = 110;
/** One is over the other by this part, so that they hop from side to side. */
const PLATFORM = 0.62;

const LEAST: Readonly<Record<Kind, { readonly wide: number; readonly high: number }>> = {
  floor: { wide: STAND, high: 0 },
  stairs: { wide: STAND * 2, high: 40 },
  tower: { wide: 210, high: 90 },
  box: { wide: STAND, high: 44 },
};
/** What a click puts there. */
const PLAIN: typeof LEAST = {
  floor: { wide: 240, high: 0 },
  stairs: { wide: 420, high: 160 },
  tower: { wide: 230, high: 260 },
  box: { wide: 260, high: 110 },
};

/** Something to stand on in a thing. */
export interface Level {
  readonly from: number;
  readonly to: number;
  readonly top: number;
}

function stepsOf({ x, y, wide, high, isTurned }: Thing): Level[] {
  const count = Math.max(2, Math.min(Math.floor(wide / STAND), Math.ceil(high / STEP_HIGH) + 1));
  const long = wide / count;
  return Array.from({ length: count }, (_, i): Level => {
    const place = isTurned ? count - 1 - i : i;
    return { from: x + place * long, to: x + (place + 1) * long, top: y + high * (1 - i / (count - 1)) };
  });
}

function platformsOf({ x, y, wide, high }: Thing): Level[] {
  const count = Math.max(1, Math.round(high / STOREY));
  const long = Math.max(STAND, wide * PLATFORM);
  const platforms = Array.from({ length: count }, (_, i): Level => {
    const from = i % 2 ? x + wide - long : x;
    return { from, to: from + long, top: y + (high * i) / count };
  });
  return [...platforms, { from: x, to: x + wide, top: y + high }];
}

export function levelsOf(thing: Thing): readonly Level[] {
  if (thing.kind === "stairs") return stepsOf(thing);
  if (thing.kind === "tower") return platformsOf(thing);
  const { x, y, wide, high } = thing;
  return [{ from: x, to: x + wide, top: y + high }];
}

/** For the room. They keep their names, so a pet moves along with what it stands on. */
export const surfacesIn = (thing: Thing): PetSurface[] =>
  levelsOf(thing).map((level, i) => ({ id: `own:${thing.id}:${i}`, ...level, ...(thing.kind === "box" && { walls: thing.high }) }));

export type Room = Pick<PetRoom, "width" | "height" | "left" | "top" | "surfaces">;
type Spot = readonly [x: number, y: number];
type Shape = Pick<Thing, "x" | "y" | "wide" | "high" | "isTurned">;

const clamp = (at: number, least: number, most: number): number => Math.max(least, Math.min(most, at));

/** So near to something that is there already it lies right on it. */
const SNAPS = 14;

/** All of it on the page, and its foot level with what is near. */
export function placed<T extends Thing>(thing: T, room: Room): T {
  const { left = 0, top = 0, width, height } = room;
  const wide = Math.min(thing.wide, width);
  const high = Math.min(thing.high, height);
  const x = clamp(thing.x, left, left + width - wide);
  const foot = clamp(thing.y + high, top + high, top + height);
  const near = room.surfaces.find((one) => one.from < x + wide && one.to > x && Math.abs(one.top - foot) < SNAPS);
  return { ...thing, x, wide, high, y: (near?.top ?? foot) - high };
}

/** What a stroke from one point to another makes. It is never smaller than a pet needs. */
export function shapeFrom(kind: Kind, [x1, y1]: Spot, [x2, y2]: Spot): Shape {
  const least = LEAST[kind];
  const wide = Math.max(least.wide, Math.abs(x2 - x1));
  const high = kind === "floor" ? 0 : Math.max(least.high, Math.abs(y2 - y1));
  const isUpToTheLeft = (x2 - x1) * (y2 - y1) > 0;
  return { x: x2 < x1 ? x1 - wide : x1, y: kind === "floor" ? y1 : y2 < y1 ? y1 - high : y1, wide, high, ...(kind === "stairs" && isUpToTheLeft && { isTurned: true }) };
}

/** A click there puts a plain one round it. */
export function plainAt(kind: Kind, [x, y]: Spot): Shape {
  const { wide, high } = PLAIN[kind];
  return { x: x - wide / 2, y: y - high, wide, high };
}

/** Its corners, or the ends of a floor. */
export type Corner = readonly [across: 0 | 1, down: 0 | 1];
export const cornersOf = ({ high }: Pick<Thing, "high">): readonly Corner[] => (high ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0]]);
export const cornerAt = ({ x, y, wide, high }: Shape, [across, down]: Corner): Spot => [x + wide * across, y + high * down];

/** One corner goes to a point, and the one across from it stays. */
export function resized(thing: Thing, [across, down]: Corner, [x, y]: Spot): Thing {
  const least = LEAST[thing.kind];
  const [right, foot] = [thing.x + thing.wide, thing.y + thing.high];
  const wide = Math.max(least.wide, across ? x - thing.x : right - x);
  const high = thing.high ? Math.max(least.high, down ? y - thing.y : foot - y) : 0;
  return { ...thing, wide, high, x: across ? thing.x : right - wide, y: down || !thing.high ? thing.y : foot - high };
}

/** So near counts as on it. */
const NEAR = 12;

export function isOn(thing: Thing, [x, y]: Spot): boolean {
  if (levelsOf(thing).some(({ from, to, top }) => x > from - NEAR && x < to + NEAR && y > top - NEAR && y < top + NEAR * 2)) return true;
  if (y < thing.y || y > thing.y + thing.high) return false;
  if (thing.kind === "tower") return Math.abs(x - thing.x - thing.wide / 2) < NEAR;
  return thing.kind === "box" && Math.min(Math.abs(x - thing.x), Math.abs(x - thing.x - thing.wide)) < NEAR;
}
