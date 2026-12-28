/**
 * How each kind of animal walks. A step is the same physics for all of them (feet.ts, walking.ts). What differs is when
 * each foot leaves the floor, how long it stays down, and what the rest of the body does meanwhile.
 */
import type { PoseName } from "./gaits";

export type Pace = "walk" | "trot" | "run";

/** `starts`: when each foot leaves the floor, as a part of the stride: left and right in front, then behind. The larger, the earlier. */
export interface Beat {
  readonly starts: readonly [number, number, number, number];
  /** How much of the stride a foot is down. */
  readonly down: number;
  /** How high it is lifted, and how much the body goes up and down with it, in cm. */
  readonly lift: number;
  readonly bounce: number;
}

export interface Stride {
  readonly beats: Readonly<Record<Pace, Beat>>;
  /** It goes from a walk to a trot, and from there to a gallop, between these speeds in cm a second. */
  readonly trots: readonly [number, number];
  readonly gallops: readonly [number, number] | null;
  /** Strides a second when it stands nearly still, and how many more for every cm a second: walking, and from a trot on. */
  readonly rates: { readonly walk: readonly [number, number]; readonly trot: readonly [number, number] };
  /** Steps more often than a cat with such legs would, and takes shorter ones. */
  readonly quick: number;
  /** How far it leans over the foot it stands on. */
  readonly sways: number;
  /** How far apart left and right are as it goes: 0 is one line in the snow. */
  readonly track: number;
  /** Its head goes down with every step in front, in cm, and is carried this much lower than when it stands. */
  readonly nods: number;
  readonly stoops: number;
  /** How far its toes point inwards. */
  readonly toesIn: number;
}

/** Four beats, a quarter of the stride apart: a hind foot, and then the front foot on the same side. */
const FOUR_BEATS = [0.75, 0.25, 0, 0.5] as const;
/** Both feet of a side nearly together. */
const SIDE_BY_SIDE = [0.92, 0.42, 0, 0.5] as const;
/** The two feet across from each other together. */
const ACROSS = [0.5, 0, 0, 0.5] as const;
/** The hind pair, and then the front pair. */
const PAIRS = [0.5, -0.41, 0, 0.09] as const;

const CAT: Stride = {
  beats: {
    walk: { starts: FOUR_BEATS, down: 0.66, lift: 3.2, bounce: 0.45 },
    trot: { starts: ACROSS, down: 0.52, lift: 3.6, bounce: 1.3 },
    run: { starts: PAIRS, down: 0.36, lift: 4.4, bounce: 0 },
  },
  trots: [30, 46], gallops: [64, 90], rates: { walk: [0.85, 0.028], trot: [1.9, 0.0165] }, quick: 1, sways: 1, track: 1, nods: 0, stoops: 0, toesIn: 0,
};

type Changes = Partial<Omit<Stride, "beats">> & { readonly [K in Pace]?: Partial<Beat> };
const like = ({ beats, ...rest }: Stride, { walk, trot, run, ...changes }: Changes): Stride => ({
  ...rest, ...changes, beats: { walk: { ...beats.walk, ...walk }, trot: { ...beats.trot, ...trot }, run: { ...beats.run, ...run } },
});

/** Dogs trot whenever they can. */
const DOG = like(CAT, { trots: [24, 38], quick: 1.05, trot: { bounce: 1.1 } });
const HORSE = like(CAT, { walk: { down: 0.64, lift: 3 }, trot: { lift: 5, bounce: 2 }, run: { down: 0.38, lift: 5.4 }, quick: 0.92, nods: 0.6 });
/** Flat feet, one side and then the other, and everything on top of them rolls along. */
const BEAR = like(CAT, { walk: { starts: SIDE_BY_SIDE, down: 0.7, lift: 2.2, bounce: 0.3 }, trot: { starts: SIDE_BY_SIDE, down: 0.56, lift: 2.6, bounce: 0.7 }, sways: 2.4, nods: 0.5, stoops: 2, toesIn: 0.5 });

const HOP: Beat = { starts: [0.42, 0.5, 0, 0.04], down: 0.5, lift: 4.2, bounce: 0 };

export const STRIDES = {
  cat: CAT,
  /** A large cat has time. Its head is low, and its shoulders roll. */
  prowl: like(CAT, { walk: { down: 0.7, lift: 2.6, bounce: 0.3 }, quick: 0.82, sways: 1.5, track: 0.6, stoops: 2.6 }),
  dog: DOG,
  /** Short legs have to hurry, and what is on top of them wobbles. */
  patter: like(DOG, { quick: 1.15, sways: 1.5, trot: { bounce: 1.5 } }),
  /** All feet in one line, for hours: nothing goes up and down that need not. */
  lope: like(DOG, { track: 0.25, stoops: 1.8, sways: 0.6, trot: { lift: 2.8, bounce: 0.5 } }),
  /** A dog that walks like a cat, on tiptoe. */
  tiptoe: like(DOG, { track: 0.2, quick: 1.2, sways: 0.6, stoops: 0.8, trot: { lift: 2.6, bounce: 0.6 } }),
  horse: HORSE,
  /** Legs too long for a trot: they would hit each other. So both legs of a side go together, and from there straight into a gallop. */
  giraffe: like(HORSE, { walk: { starts: SIDE_BY_SIDE, down: 0.68, lift: 2.6, bounce: 0.2 }, trot: { starts: SIDE_BY_SIDE, down: 0.58, lift: 3, bounce: 0.3 }, run: { starts: [0.5, 0.59, 0, 0.09], down: 0.42 }, trots: [40, 60], quick: 0.85, sways: 1.2, nods: 1 }),
  /** Too heavy to ever leave the floor. In a hurry it walks, only faster. */
  elephant: like(CAT, { walk: { down: 0.74, lift: 1.9, bounce: 0.1 }, trot: { starts: FOUR_BEATS, down: 0.64, lift: 2.4, bounce: 0.2 }, run: { starts: FOUR_BEATS, down: 0.56 }, gallops: null, sways: 1.5, nods: 0.5 }),
  /** In no hurry, with its head going up and down. */
  plod: like(HORSE, { walk: { down: 0.72, lift: 2, bounce: 0.3 }, trot: { lift: 3, bounce: 1.4 }, trots: [34, 50], quick: 0.88, sways: 1.5, nods: 0.9, stoops: 1.6 }),
  /** On its toes, like somebody in high heels. */
  trip: like(CAT, { walk: { down: 0.62, lift: 1.8, bounce: 0.35 }, trot: { lift: 2.2, bounce: 0.9 }, trots: [22, 34], quick: 1.3, sways: 0.8, track: 0.8, nods: 0.3, stoops: 1 }),
  sheep: like(CAT, { walk: { down: 0.64, lift: 2.2 }, trot: { lift: 2.6, bounce: 1.6 }, trots: [26, 40], quick: 1.15, nods: 0.4 }),
  bear: BEAR,
  /** Its back is round, and its nose is where its paws are. */
  shuffle: like(BEAR, { sways: 1.7, quick: 1.15, stoops: 2.4, toesIn: 0.25 }),
  /** So quick that you hardly see its feet, with its nose just over the floor. */
  scurry: like(CAT, { walk: { down: 0.6, lift: 1.5, bounce: 0.2 }, trot: { lift: 1.8, bounce: 0.4 }, trots: [18, 28], quick: 1.35, sways: 0.5, stoops: 1.6 }),
  /** One foot at a time, each of them put down for good, with a house on top. */
  creep: like(CAT, { walk: { down: 0.8, lift: 1.7, bounce: 0.1 }, trot: { starts: FOUR_BEATS, down: 0.74, lift: 1.9, bounce: 0.1 }, run: { starts: FOUR_BEATS, down: 0.7, lift: 2 }, gallops: null, quick: 0.95, sways: 1.8, nods: 0.5 }),
  /** Legs out to the side, two across from each other at a time, and its belly just over the floor. */
  dart: like(CAT, { walk: { starts: ACROSS, down: 0.6, lift: 1.4, bounce: 0 }, trot: { lift: 1.6, bounce: 0.1 }, run: { starts: ACROSS, down: 0.42, lift: 1.8 }, trots: [12, 24], quick: 1.35, sways: 0.7 }),
  /** Both hind feet, and then the front ones: a rabbit knows nothing else. */
  hop: like(CAT, { walk: HOP, trot: HOP, run: HOP, rates: { walk: [2.1, 0.012], trot: [2.1, 0.012] }, gallops: [4, 14] }),
} satisfies Record<string, Stride>;

export type StrideName = keyof typeof STRIDES;

/** Its head is only low in these: not when it sits, or lies. */
export const GOES: ReadonlySet<PoseName> = new Set(["stand", "run"]);
