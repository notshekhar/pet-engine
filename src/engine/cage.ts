/**
 * A cage to lock them in. It comes down on a rope and hangs there until all of them have run home and stand under it. Then it
 * drops. From then on it is their whole room: its bars are walls, and its roof is the ceiling. The key lets them out again.
 */
import { bodyOf } from "./animals";
import { pullOf } from "./behindBars";
import { isFree, setPlan } from "./ideas";
import { type Action, type ActionName, type Pet, type Plan, type Spring, chance, chase, still } from "./pet";
import { isWoolHere, otherSurfaces } from "./places";
import { sceneAt } from "./screens";
import { GRAVITY, STEP } from "./skeleton";
import { have } from "./surprises/cast";
import { type Surface, type World, baseOf, movePet, moveWoolAlong, surfaceAt } from "./surfaces";
import { type Vec, clamp } from "./vectors";

export interface Cage {
  part: "comes" | "falls" | "shut" | "goes";
  /** Seconds since that began. */
  t: number;
  /** Its middle, how wide it is, and how high its bottom is, in cm. */
  x: number;
  wide: number;
  y: number;
  vy: number;
  /** Who stands under it from left to right, so that they need not run past each other. */
  line: readonly Pet[];
  /** What it stands on, or is going to. */
  home: Surface;
  /** How far its top leans to the right for every cm of its height. */
  readonly sway: Spring;
  /** 0 is open, 1 is shut. */
  readonly lock: Spring;
  /** The longest that one of them is stunned by a wall: more than a moment ago, and somebody has just hit the bars. */
  stunned: number;
}

export const CAGE_TALL = 96;
/** Half as deep as it is, from the bars in front of them to the ones behind. */
export const CAGE_DEEP = 17;
/** Half as large as its lock. */
export const LOCK_SIZE = 7;
/** The lock hangs on the bars in front, to the right, over the heads of those who sit there. */
export const lockOf = ({ x, wide, y }: Pick<Cage, "x" | "wide" | "y">): Vec => [x + wide / 2 - 24, y + 48, CAGE_DEEP];

/** Room to turn round in, and so much more for each of them as large as a cat, in cm. */
const ROOM_TO_TURN = 105;
const ROOM_FOR_ONE = 45;

/** From the middle of a cat to its nose or tail, in cm: nobody stands under the bars when it drops. */
const HALF_A_PET = 30;

const widthFor = (sizes: readonly number[], { from, to }: Surface): number => Math.min(ROOM_TO_TURN + ROOM_FOR_ONE * sum(sizes), to - from);
const sum = (sizes: readonly number[]): number => sizes.reduce((all, size) => all + size, 0);
const sizesOf = (pets: readonly Pet[]): number[] => pets.map(({ size }) => size);

const middleOf = ({ from, to }: Surface): number => (from + to) / 2;

/** `isShut`: they were in it when they were last seen, and nobody has let them out. */
/** `sizes`: of those who go into it. */
export function newCage(sizes: readonly number[], world: World, isShut: boolean): Cage | null {
  const home = baseOf(world.surfaces);
  if (!home || world.depth) return null;
  const x = middleOf(home);
  return { part: isShut ? "shut" : "comes", t: isShut ? SETTLED : 0, x, wide: widthFor(sizes, home), y: isShut ? home.y : sceneOfCage({ x, home }, world).top + 10, vy: 0, line: [], home, sway: still(0), lock: still(isShut ? 1 : 0), stunned: 0 };
}

/** Its screen, and no other: it comes down into that one from above. */
export const sceneOfCage = ({ x, home }: Pick<Cage, "x" | "home">, world: World): World => sceneAt(world, x, home.y);

/** The room they live in: the cage, once it is shut, or all there is. */
export function roomWith(cage: Cage | null, world: World): World {
  if (cage?.part !== "shut") return world;
  const [left, right] = [cage.x - cage.wide / 2, cage.x + cage.wide / 2];
  return { left, right, top: cage.home.y + CAGE_TALL, depth: 0, surfaces: [{ ...cage.home, from: left, to: right }], isCage: true };
}

const isBetween = ({ x, wide }: Cage, at: number, margin: number): boolean => Math.abs(at - x) < wide / 2 - margin;

/** The room its wool rolls in. It may have stayed outside, and your hand goes in and out as it likes. */
export function roomOfWool({ wool, hold }: Pet, cage: Cage | null, world: World): World {
  const isIn = cage !== null && isBetween(cage, wool.x, 0) && wool.y < cage.home.y + CAGE_TALL;
  return isIn && hold?.what !== "wool" ? roomWith(cage, world) : world;
}

/** Whether it still has to be drawn anew all the time. */
export const isCageMoving = ({ part, t, sway }: Cage): boolean => part !== "shut" || t < SETTLED || Math.abs(sway.v) > 0.004 || Math.abs(sway.at) > 0.002;
/** Seconds after which the rope is gone, the dust has settled and the lock is shut. */
const SETTLED = 1.4;

function next(cage: Cage, part: Cage["part"]): void {
  cage.part = part;
  cage.t = 0;
}

/** Moves it on by STEP seconds. True when it is gone. */
export function stepCage(cage: Cage, pets: readonly Pet[], world: World): boolean {
  cage.t += STEP;
  standOn(cage, pets, baseOf(world.surfaces) ?? cage.home);
  cage.wide += clamp(widthFor(sizesOf(pets), cage.home) - cage.wide, -WIDENS * STEP, WIDENS * STEP);
  chase(cage.sway, 0, 19, 0.12);
  chase(cage.lock, cage.part === "shut" && cage.t > LOCKS_AFTER ? 1 : 0, 26, 0.6);
  PARTS[cage.part](cage, pets, world);
  return cage.part === "goes" && cage.y > sceneOfCage(cage, world).top;
}
/** In cm a second, when somebody moves in. */
const WIDENS = 70;
const LOCKS_AFTER = 0.75;

/** The Dock grew, moved or went away. Once it is shut, everybody in it moves along. */
function standOn(cage: Cage, pets: readonly Pet[], home: Surface): void {
  const by: Vec = [middleOf(home) - cage.x, home.y - cage.home.y, 0];
  cage.home = home;
  if (!by[0] && !by[1]) return;
  cage.x += by[0];
  if (cage.part !== "shut") return;
  cage.y += by[1];
  for (const pet of pets) {
    movePet(pet, by);
    if (isBetween(cage, pet.wool.x + by[0], 0)) moveWoolAlong(pet.wool, by);
  }
}

/** So far over the highest ear it waits, in cm, and so fast it is let down and pulled up. */
const HANGS_OVER = 58;
const LET_DOWN = 170;
const PULLED_UP = 430;
/** It stands on its feet a moment longer while the lock springs open. */
const OPENS_FOR = 0.55;
/** What is left of its speed when it hits the floor. */
const BOUNCES = 0.26;

const PARTS: Record<Cage["part"], (cage: Cage, pets: readonly Pet[], world: World) => void> = {
  comes(cage, pets, world) {
    const hangs = Math.min(cage.home.y + HANGS_OVER, sceneOfCage(cage, world).top - 20);
    cage.y += clamp((hangs - cage.y) * 3, -LET_DOWN, LET_DOWN) * STEP;
    cage.sway.v += Math.sin(cage.t * 2.6) * 0.1 * STEP;
    if (cage.line.length !== pets.length || !pets.every((pet) => cage.line.includes(pet))) cage.line = pets.toSorted((one, other) => one.x - other.x);
    cage.line.forEach((pet, i) => comeUnder(cage, pet, placeFor(cage, i), world));
    if (cage.t > LEAST_WAIT && pets.every((pet) => isUnder(cage, pet))) next(cage, "falls");
  },
  falls(cage, pets) {
    cage.vy -= GRAVITY * STEP;
    cage.y += cage.vy * STEP;
    if (cage.y > cage.home.y) return;
    cage.y = cage.home.y;
    // One of them got away: it is pulled up, and they try again.
    const areIn = pets.every((pet) => !pet.hold && isBetween(cage, pet.x, (HALF_A_PET / 2) * pet.size) && Math.abs(pet.floor - cage.home.y) < 1);
    next(cage, areIn ? "shut" : "comes");
    if (areIn) pets.forEach(getAFright);
    cage.vy = areIn ? -cage.vy * BOUNCES : 0;
    cage.sway.v += 0.5;
  },
  shut(cage, pets) {
    cage.vy -= GRAVITY * STEP;
    cage.y += cage.vy * STEP;
    if (cage.y < cage.home.y) {
      cage.y = cage.home.y;
      cage.vy = cage.vy < -20 ? -cage.vy * BOUNCES : 0;
    }
    feelThem(cage, pets);
  },
  goes(cage) {
    if (cage.t < OPENS_FOR) return;
    cage.vy = Math.min(PULLED_UP, cage.vy + 620 * STEP);
    cage.y += cage.vy * STEP;
  },
};

/** It hangs there for a moment, even when all of them are there already. */
const LEAST_WAIT = 1.6;

/** Side by side, from left to right, each with as much room as it needs. */
function placeFor({ x, wide, line }: Cage, i: number): number {
  const sizes = sizesOf(line);
  const [first, last] = [sizes[0]!, sizes.at(-1)!];
  const [from, to] = [x - wide / 2 + (HALF_A_PET + 4) * first, x + wide / 2 - (HALF_A_PET + 4) * last];
  if (sizes.length === 1 || from > to) return x;
  // Between the middles of the first and the last of them.
  const before = sum(sizes.slice(0, i)) + (sizes[i]! - first) / 2;
  return from + ((to - from) * before) / (sum(sizes) - (first + last) / 2);
}

/** On its way, or in the middle of something that it has to finish. */
const ON_THE_WAY: ReadonlySet<ActionName> = new Set<Action["do"]>(["go", "travel", "jump", "land", "take", "putDown", "purr"]);

const isUnder = (cage: Cage, pet: Pet): boolean => isFree(pet) && pet.plan[0]?.do === "stare" && isBetween(cage, pet.x, (HALF_A_PET - 6) * pet.size) && Math.abs(pet.floor - cage.home.y) < 1;

/** Stands in its place and stares at what hangs over it, or is on its way there. */
function comeUnder(cage: Cage, pet: Pet, place: number, world: World): void {
  if (!isFree(pet) || ON_THE_WAY.has(pet.plan[0]?.do ?? "rest")) return;
  const isHome = surfaceAt(world.surfaces, pet.x, pet.floor)?.id === cage.home.id;
  pet.goal = { x: place, look: [cage.x, cage.y + CAGE_TALL / 3, 6] };
  if (isHome && Math.abs(pet.x - place) < 5 && !pet.hasWool) have(pet, { do: "stare" });
  else setPlan(pet, wayUnder(cage, pet, place, isHome, world));
}

/** For so long somebody goes back for its wool, in seconds. */
const FETCHES_FOR = 9;

function wayUnder(cage: Cage, pet: Pet, place: number, isHome: boolean, world: World): Plan[] {
  const fetches = !pet.hasWool && cage.t < FETCHES_FOR && isWoolHere(pet, world) && !(isHome && isBetween(cage, pet.wool.x, 0));
  const others = otherSurfaces(pet, world);
  // From high up the way home may lead over something else.
  const to = others.find(({ id }) => id === cage.home.id) ?? others[Math.floor(chance(pet) * others.length)];
  return [
    ...(fetches ? [{ do: "take" } as const] : []),
    ...(isHome || !to ? [] : [{ do: "travel", to: to.id, pace: "run" } as const]),
    // Without a way down from here it looks for one somewhere else.
    { do: "go", x: isHome || to?.id === cage.home.id ? place : pet.x + (chance(pet) - 0.5) * 120, pace: "run" },
    ...(fetches || pet.hasWool ? [{ do: "putDown" } as const] : []),
  ];
}

/** What they do about it at first, each something else. */
const MINDS_IT: readonly (readonly Plan[])[] = [[{ do: "rattle", for: 4 }], [{ do: "lookOut" }], [{ do: "rest", pose: "sit", for: 2 }, { do: "rattle", for: 3 }], [{ do: "sniff" }, { do: "meow" }], [{ do: "sulk" }]];

function getAFright(pet: Pet, i: number): void {
  pet.goal = null;
  pet.fluff.at = 1.9;
  if (isFree(pet)) setPlan(pet, [{ do: "flinch", high: 8, x: pet.x }, ...MINDS_IT[i % MINDS_IT.length]!]);
}

/** A body that flies against the bars shakes all of it, and so do paws that pull at them. */
function feelThem(cage: Cage, pets: readonly Pet[]): void {
  const stunned = Math.max(0, ...pets.map(({ loose }) => loose?.stun.left ?? 0));
  if (stunned > cage.stunned) cage.sway.v += stunned * 1.6 * (pets.some(({ loose, x }) => loose?.stun.left && x < cage.x) ? -1 : 1);
  cage.stunned = stunned;
  for (const pet of pets) if (pet.plan[0]?.do === "rattle") cage.sway.v += pullOf(pet.plan[0]) * 0.55 * bodyOf(pet).girth * STEP;
}

/** Lets it down for them, or down again if it was just on its way up. */
export const lower = (cage: Cage): void => {
  if (cage.part === "goes") next(cage, "comes");
};

/** Opens the lock. They are glad, and off they go. */
export function release(cage: Cage, pets: readonly Pet[]): void {
  if (cage.part === "goes") return;
  const wasShut = cage.part === "shut";
  next(cage, "goes");
  cage.vy = 0;
  pets.forEach((pet, i) => {
    pet.goal = null;
    if (!isFree(pet)) return;
    const way = pet.x + (i % 2 ? -1 : 1) * cage.wide * 0.8;
    setPlan(pet, wasShut ? [{ do: "cheer" }, { do: "go", x: way, pace: "run" }, { do: "jump", high: 14 }] : []);
  });
}
