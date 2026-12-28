/**
 * Several screens side by side, or one over the other, are one room. It has a wall or a ceiling only where no other screen
 * goes on, and each of them has a bottom of its own to stand on. Where there is no screen there is nothing: nobody gets there.
 */
import type { Pet } from "./pet";
import { type Surface, type World, homeIn, lowestOf } from "./surfaces";
import { clamp, hypot } from "./vectors";

/** One of them, in cm. */
export interface Screen {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** Two bottoms, or a paw and a bottom, that are no further apart than this are at one height, in cm. */
const LEVEL = 1;

type OnScreens = World & { readonly screens: readonly Screen[] };
const isSeveral = (world: World): world is OnScreens => world.screens !== undefined && world.screens.length > 1;
const outside = (at: number, from: number, to: number): number => at - clamp(at, from, to);
const farFrom = ({ left, right, bottom, top }: Screen, x: number, y: number): number => hypot(outside(x, left, right), outside(y, bottom, top));

/** The screen a point is on, or the nearest one: a nose can be over the edge. */
export const screenAt = (screens: readonly Screen[], x: number, y: number): Screen => screens.reduce((best, one) => (farFrom(one, x, y) < farFrom(best, x, y) ? one : best));

const touches = (oneEnd: number, otherStart: number): boolean => Math.abs(oneEnd - otherStart) < LEVEL;

/** From `start` on, over every one that begins where the last one ends. */
function reach(all: readonly Screen[], start: number, from: keyof Screen, to: keyof Screen): number {
  const next = all.find((one) => touches(one[from], start) && !touches(one[to], start));
  return next ? reach(all, next[to], from, to) : start;
}

/** What there is for something at this place: as far as it could go to both sides, and up. */
export function withinScreens(world: World, x: number, y: number): World {
  if (!isSeveral(world)) return world;
  const { screens } = world;
  const here = screenAt(screens, x, y);
  const [height, across] = [clamp(y, here.bottom, here.top), clamp(x, here.left, here.right)];
  const row = screens.filter(({ bottom, top }) => height > bottom - LEVEL && height <= top);
  const stack = screens.filter(({ left, right }) => across >= left && across <= right);
  return { ...world, left: reach(row, here.left, "right", "left"), right: reach(row, here.right, "left", "right"), top: reach(stack, here.top, "bottom", "top") };
}

/** The bottom of whatever screen this is on. */
export const bottomAt = (world: World, x: number, y: number): number => (isSeveral(world) ? screenAt(world.screens, x, y).bottom : lowestOf(world.surfaces));

/** The screen of this place, and those beside it with their bottoms at the same height: one long floor. */
export function rowAt(screens: readonly Screen[], x: number, y: number): readonly Screen[] {
  const here = screenAt(screens, x, y);
  const level = screens.filter(({ bottom }) => touches(bottom, here.bottom));
  const [left, right] = [reach(level, here.left, "right", "left"), reach(level, here.right, "left", "right")];
  return level.filter((one) => one.left >= left && one.right <= right);
}

/** Only the row of screens at this place, as if there were no others: for what comes in from its sides, or from above. */
export function sceneAt(world: World, x: number, y: number): World {
  if (!isSeveral(world)) return world;
  const row = rowAt(world.screens, x, y);
  if (row.length === world.screens.length) return world;
  const [left, right] = [Math.min(...row.map((one) => one.left)), Math.max(...row.map((one) => one.right))];
  const [bottom, top] = [row[0]!.bottom, Math.max(...row.map((one) => one.top))];
  const surfaces = world.surfaces
    .filter(({ from, to, y: height }) => to > left && from < right && height > bottom - LEVEL && height < top)
    .map((surface) => ({ ...surface, from: Math.max(surface.from, left), to: Math.min(surface.to, right) }));
  return { ...world, left, right, top, surfaces, screens: row };
}

/** Their home, for one that is on the same screen. You have put it on another one: then it stays there. */
export function homeOf({ x, floor }: Pick<Pet, "x" | "floor">, world: World): Surface | undefined {
  const home = homeIn(world.surfaces);
  if (!home || !isSeveral(world)) return home;
  const { screens } = world;
  return screenAt(screens, x, floor) === screenAt(screens, (home.from + home.to) / 2, home.y) ? home : undefined;
}
