/**
 * What there is to stand on, as the app tells it: a Dock, the tops of windows, the bottom of the screen. They come and go
 * and move while a pet stands on them, so all it knows of one is its id.
 */
import { JUMPS_OVER, arcOf } from "./flight";
import type { Pet, Wool } from "./pet";
import { sinksOf } from "./gliding";
import type { Screen } from "./screens";
import { type Vec, add, clamp } from "./vectors";

export interface Surface {
  readonly id: string;
  /** Its two ends, and how high it is, in cm. */
  readonly from: number;
  readonly to: number;
  readonly y: number;
  /** Where pets live while it is there. */
  readonly isHome?: boolean;
  /** It is the floor of a box with walls this high, in cm (pens.ts). */
  readonly walls?: number;
}

export interface World {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  /** 0: pets walk on lines, seen from the side. More: the whole screen is one floor this deep, for a pet that follows you. */
  readonly depth: number;
  readonly surfaces: readonly Surface[];
  /** What all of it is made of, where that is more than one screen (screens.ts). */
  readonly screens?: readonly Screen[];
  /** They are locked in (cage.ts). */
  readonly isCage?: boolean;
}

export const homeIn = (surfaces: readonly Surface[]): Surface | undefined => surfaces.find(({ isHome }) => isHome);

/** Where pets come from and stay: at home, or at the bottom of the screen without one. */
export const baseOf = (surfaces: readonly Surface[]): Surface | undefined => homeIn(surfaces) ?? surfaces[0];

/** So close to a surface, in cm, that it counts as standing on it. */
const ON_IT = 0.6;

/** The highest surface under a point that is `height` up. */
export const surfaceUnder = (surfaces: readonly Surface[], x: number, height: number): Surface | null =>
  surfaces
    .filter((surface) => x >= surface.from && x <= surface.to && surface.y + 4 < height)
    .reduce<Surface | null>((best, surface) => (best && best.y > surface.y ? best : surface), null);

/** Nobody hops up through the floor of a box, or is blown into it, and stays there. For one that is in it there is nothing else (pens.ts). */
export const besideBoxes = (surfaces: readonly Surface[]): readonly Surface[] => (surfaces.length > 1 ? surfaces.filter(({ walls }) => walls === undefined) : surfaces);

export const lowestOf = (surfaces: readonly Surface[]): number => surfaces.reduce((lowest, { y }) => Math.min(lowest, y), Infinity);

/** The surface something stands on. A pet may have its feet a little over the end: `over`. */
export const surfaceAt = (surfaces: readonly Surface[], x: number, floor: number, over = 6): Surface | undefined =>
  surfaces.find(({ from, to, y }) => Math.abs(y - floor) < ON_IT && x >= from - over && x <= to + over);

/** Pets keep this far from the ends of what they walk on. */
const EDGE = 14;
/** And this far from bars and walls: over an edge a nose can hang, but not through a wall. */
const FROM_BARS = 24;

/** The part of its surface a pet may walk on. */
export function roomOf(pet: Pet, world: World): [from: number, to: number] {
  const here = surfaceAt(world.surfaces, pet.x, pet.floor);
  const { from, to } = here ?? { from: world.left, to: world.right };
  const keeps = world.isCage || here?.walls ? FROM_BARS : EDGE;
  return [Math.min(from + keeps, pet.x), Math.max(to - keeps, pet.x)];
}

/** Where on `target` something comes down that falls from `height` without landing on anything higher first. */
export function openSpans(target: Surface, surfaces: readonly Surface[], height: number): [from: number, to: number][] {
  let open: [number, number][] = [[target.from + EDGE / 2, target.to - EDGE / 2]];
  for (const { from, to, y } of surfaces) {
    if (y <= target.y + ON_IT || y > height + ON_IT) continue;
    open = open.flatMap(([a, b]): [number, number][] => [[a, Math.min(b, from - EDGE / 2)], [Math.max(a, to + EDGE / 2), b]]);
  }
  return open.filter(([a, b]) => b >= a);
}

/** As high and as far as a pet can jump, in cm. */
const HIGHEST_JUMP = 330;
const LONGEST_JUMP = 150;

export interface Jump {
  /** Where it jumps from, and where it lands. */
  readonly from: number;
  readonly x: number;
  /** How high it goes over the higher of the two, in cm. */
  readonly high: number;
}

type Span = readonly [from: number, to: number];

function jumpUp(x: number, room: Span, [a, b]: Span): Jump {
  const start = clamp(clamp(x, a - LONGEST_JUMP / 2, b + LONGEST_JUMP / 2), ...room);
  return { high: JUMPS_OVER, from: start, x: clamp(start, Math.min(b, a + 20), Math.max(a, b - 20)) };
}

/** Its tail end has to be past the edge too, in cm. */
const TAIL_CLEARS = 9;

/** The higher it hops the steeper it comes down: so it gets to what is right under it, past something else that is in the way. */
const HOPS_DOWN = [JUMPS_OVER, 22, 34] as const;

/** Down from the very edge, and so far out that it is past the edge before it is as low as where it left: or it lands where it was. */
function jumpDown(x: number, room: Span, [a, b]: Span, rise: number, sinks?: number): Jump[] {
  const start = clamp(clamp(x, a, b), ...room);
  const edge = clamp(start, a, b);
  const clears = edge - start + Math.sign(edge - start) * TAIL_CLEARS;
  return HOPS_DOWN.map((high): Jump => {
    const { over, lasts } = arcOf(rise, high, sinks);
    return { from: start, x: start + (clears * lasts) / over, high };
  }).filter(({ x: lands }) => lands >= a && lands <= b);
}

/** The jump that takes a pet to `target`, or null when it cannot get there in one. Nobody jumps into a box, or out of it. */
export function jumpTo(pet: Pet, world: World, target: Surface): Jump | null {
  if (target.walls || surfaceAt(world.surfaces, pet.x, pet.floor)?.walls) return null;
  const rise = target.y - pet.floor;
  if (Math.abs(rise) < ON_IT || rise > HIGHEST_JUMP) return null;
  const [from, to] = roomOf(pet, world);
  const spans = openSpans(target, world.surfaces, Math.max(pet.floor, target.y));
  const jumps = rise > 0 ? spans.map((span) => jumpUp(clamp(pet.x, from, to), [from, to], span)) : spans.flatMap((span) => jumpDown(clamp(pet.x, from, to), [from, to], span, rise, sinksOf(pet)));
  const near = jumps.filter((jump) => Math.abs(jump.x - jump.from) <= LONGEST_JUMP);
  return near.sort((one, two) => Math.abs(one.from - pet.x) - Math.abs(two.from - pet.x))[0] ?? null;
}

/** A surface that moves further than this in one go is pulled away from under a pet, not moved along with it. */
const TOO_FAR = { x: 40, y: 18 };

/** How far the surface under something has moved, if it is still under it. */
function moveOf(before: readonly Surface[], after: readonly Surface[], x: number, floor: number): Vec | null {
  const was = surfaceAt(before, x, floor);
  const is = was && after.find(({ id }) => id === was.id);
  if (!is) return null;
  const [left, right, up] = [is.from - was.from, is.to - was.to, is.y - was.y];
  // Only one end moved: it was made wider or narrower, and what stands on it stays where it is.
  const along = Math.abs(left - right) < 1 ? left : 0;
  if ((!along && !up) || Math.abs(along) > TOO_FAR.x || Math.abs(up) > TOO_FAR.y) return null;
  return [along, up, 0];
}

export function movePet(pet: Pet, by: Vec): void {
  pet.x += by[0];
  pet.z += by[2];
  pet.floor += by[1];
  for (const height of [pet.hip, pet.chest]) height.y += by[1];
  pet.head.height.at += by[1];
  for (const leg of pet.legs) {
    leg.at = add(leg.at, by);
    leg.from = add(leg.from, by);
  }
  pet.joints = pet.joints.map((joint) => add(joint, by));
  pet.before = pet.before.map((joint) => add(joint, by));
}

export function moveWoolAlong(wool: Wool, by: Vec): void {
  wool.x += by[0];
  wool.y += by[1];
  wool.z += by[2];
  wool.thread = wool.thread.map((point) => add(point, by));
  wool.threadBefore = wool.threadBefore.map((point) => add(point, by));
}

/** The surfaces changed: whatever stood on one that moved a little moves with it. The rest falls by itself. */
export function rideAlong(pet: Pet, before: readonly Surface[], after: readonly Surface[], radius: number): void {
  const { wool } = pet;
  const [petMove, woolMove] = [moveOf(before, after, pet.x, pet.floor), moveOf(before, after, wool.x, wool.y - radius)];
  if (petMove && !pet.inAir && !pet.loose) movePet(pet, petMove);
  if (woolMove && !pet.hold && !pet.hasWool) moveWoolAlong(wool, woolMove);
  wool.still = 0;
}
