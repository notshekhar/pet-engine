/**
 * How a round thing moves by itself: it flies, bounces, slips, rolls, and tips over an edge.
 *
 * Everything it touches is one kind of contact, with a way out (`off`): the floor, a wall, or the corner of a shelf. There it
 * loses speed into the contact and gets some of it back, and rubs until its skin moves as fast as what it touches. So a throw
 * without spin slides a little and then rolls, and one that spins backwards comes back.
 */
import type { Wool } from "./pet";
import { bottomAt } from "./screens";
import { GRAVITY, STEP } from "./skeleton";
import type { Surface, World } from "./surfaces";
import { woolSize } from "./thread";
import type { Toy } from "./toys";
import { turnAxes } from "./turning";
import { clamp, hypot } from "./vectors";

interface Stuff {
  /** How much of the speed it hits something with it comes back with. */
  readonly bounces: number;
  /** How hard it rubs, as a part of how hard it is pressed on. */
  readonly rubs: number;
  /** How hard it is to set spinning: 0.4 is full to the middle, 0.67 only a skin. */
  readonly heavyRim: number;
  /** What it loses while it rolls: as a part of its speed in a second, for it is soft. */
  readonly slows: number;
}
/** Wool gives way, and stops soon. A dog's ball is hollow and goes on. */
const STUFF: Record<Toy, Stuff> = {
  wool: { bounces: 0.42, rubs: 0.7, heavyRim: 0.4, slows: 0.8 },
  ball: { bounces: 0.72, rubs: 0.6, heavyRim: 0.55, slows: 0.45 },
};
/** And this much whatever its speed, in cm a second squared, or it would never quite stop. */
const ROLLS_OUT = 14;

/** Slower than the first it only settles, faster than the second it bounces as well as it can, in cm a second. */
const BOUNCES_FROM = 10;
const BOUNCES_WELL = 60;

const bounceOf = ({ bounces }: Stuff, speed: number): number => bounces * clamp((speed - BOUNCES_FROM) / (BOUNCES_WELL - BOUNCES_FROM), 0, 1);

/** Pushes it `deep` cm out along `[x, y]`, which has length 1. How fast it was pressed on is how much it can rub. */
function touch(wool: Wool, stuff: Stuff, [x, y]: readonly [number, number], deep: number): void {
  wool.x += x * deep;
  wool.y += y * deep;
  const into = -(wool.vx * x + wool.vy * y);
  if (into <= 0) return;
  const push = into * (1 + bounceOf(stuff, into));
  wool.vx += x * push;
  wool.vy += y * push;
  // Its skin moves against what it touches: along x and y, and towards you.
  const slips = [wool.vx * y - wool.vy * x - wool.spin[0], (wool.vz - wool.spin[1]) * Math.abs(y)] as const;
  const far = hypot(...slips);
  if (!far) return;
  const share = stuff.heavyRim / (1 + stuff.heavyRim);
  const rub = Math.min(far * share, stuff.rubs * push) / far;
  const [along, nearer] = [slips[0] * rub, slips[1] * rub];
  wool.vx -= y * along;
  wool.vy += x * along;
  wool.vz -= nearer;
  wool.spin = [wool.spin[0] + along / stuff.heavyRim, wool.spin[1] + nearer / stuff.heavyRim];
}

/** It may have sunk into a surface by this much, in cm, and still count as having come from above. */
const SINKS = 0.5;

type Spot = readonly [x: number, y: number];

/** How far something is over a surface: from the top of it, or from the nearer of its two corners. Below it that is nothing. */
function overBy({ from, to, y }: Surface, [x, height]: Spot): { far: number; off: [number, number] } {
  const [dx, dy] = [x - clamp(x, from, to), height - y];
  if (dy <= 0) return { far: 0, off: [0, 1] };
  const far = hypot(dx, dy);
  return { far, off: [dx / far, dy / far] };
}

/** How it touches a surface. It comes up through a shelf from below, so only what was over it a step ago can. */
function contactWith(surface: Surface, now: Spot, before: Spot, radius: number): { off: [number, number]; deep: number } | null {
  if (overBy(surface, before).far < radius - SINKS) return null;
  const isOverIt = now[0] >= surface.from && now[0] <= surface.to;
  // However fast it came, it has not got past the top.
  if (isOverIt) return now[1] < surface.y + radius ? { off: [0, 1], deep: surface.y + radius - now[1] } : null;
  const { far, off } = overBy(surface, now);
  return far > 0 && far < radius ? { off, deep: radius - far } : null;
}

/** Rolling on something soft takes speed away, and as much spin. */
function slowDown(wool: Wool, { slows }: Stuff): void {
  const speed = hypot(wool.vx, wool.vz);
  const kept = Math.max(0, speed - (ROLLS_OUT + speed * slows) * STEP) / (speed || 1);
  wool.vx *= kept;
  wool.vz *= kept;
  wool.spin = [wool.spin[0] * kept, wool.spin[1] * kept];
}

/** Between the sides of the room, under its top, and, seen from the side, near its line. */
function touchWalls(wool: Wool, stuff: Stuff, { left, right, top, depth }: World, radius: number): void {
  if (wool.x < left + radius) touch(wool, stuff, [1, 0], left + radius - wool.x);
  if (wool.x > right - radius) touch(wool, stuff, [-1, 0], wool.x - right + radius);
  if (wool.y > top - radius && wool.vy > 0) touch(wool, stuff, [0, -1], wool.y - top + radius);
  const [near, far] = depth ? [radius, depth] : [-LANE, LANE];
  const z = clamp(wool.z, near, far);
  if (z !== wool.z) wool.vz *= -stuff.bounces;
  wool.z = z;
}
/** So far from the line that pets walk on it gets, to you and away from you, in cm. */
const LANE = 3;

export function rollFreely(wool: Wool, world: World): void {
  const radius = woolSize(wool);
  const stuff = STUFF[wool.is!];
  const before = [wool.x, wool.y] as const;
  wool.vy -= GRAVITY * STEP;
  wool.x += wool.vx * STEP;
  wool.y += wool.vy * STEP;
  wool.z += wool.vz * STEP;
  let isDown = false;
  for (const surface of world.surfaces) {
    const contact = contactWith(surface, [wool.x, wool.y], before, radius);
    if (!contact) continue;
    touch(wool, stuff, contact.off, contact.deep);
    isDown = true;
  }
  const deep = bottomAt(world, wool.x, wool.y) + radius - wool.y;
  if (deep > 0) {
    touch(wool, stuff, [0, 1], deep);
    isDown = true;
  }
  if (isDown) slowDown(wool, stuff);
  touchWalls(wool, stuff, world, radius);
}

/** The air hardly slows its spin: what it loses of it in a second. */
const SPINS_DOWN = 0.3;

/** Turns it as fast as it spins. */
export function turnWool(wool: Wool): void {
  const kept = 1 - SPINS_DOWN * STEP;
  wool.spin = [wool.spin[0] * kept, wool.spin[1] * kept];
  const turn = STEP / woolSize(wool);
  wool.turned = turnAxes(wool.turned, [wool.spin[1] * turn, 0, -wool.spin[0] * turn]);
}
