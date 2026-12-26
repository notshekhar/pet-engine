/**
 * A long tail with a tuft, as a giraffe has: it hangs from its root like a pendulum. Nothing about it is played back. The
 * hips take it along, the hind legs push it away, and it swings on by its weight until it has come to rest. Its owner has
 * two uses for it: flies, and showing that it runs.
 */
import { bodyOf } from "./animals";
import { forwardOf, sideOf } from "./frame";
import { type Pet, type Spring, chance, chase, pickBetween } from "./pet";
import { GRAVITY, LEG, STEP, TAIL, TAIL_BONES } from "./skeleton";
import { type Vec, clamp, dot, during, minus, scaled } from "./vectors";

export interface HangingTail {
  /** How far it swings out, in radians: to the back, and to its left. */
  readonly back: Spring;
  readonly side: Spring;
  /** How far it is up, from 0 to 1. */
  readonly up: Spring;
  /** When it swats next, to which side, and how many more flies there are. */
  fly: { readonly at: number; readonly way: number; readonly more: number };
}

/** Most of its weight is this far down, as a part of its length: where the tuft begins. */
const WEIGHT_AT = 0.6;
/** So much of each swing the air takes, and the skin at its root. */
const DAMPING = 0.22;
/** The hips can jerk it no harder than this, as a part of its weight. Whatever is quicker is a foot that has just come down. */
const JERK = 1.2;

/** How far a whole step of the hind legs takes it to the side, in radians. It walks at about the rhythm of its tail, which makes more of this. */
const PELVIS = 0.15;
const HIND = LEG.filter(({ front }) => !front);

/** In seconds: how long a swat takes, and how long there is no fly. */
const SWAT = 0.75;
const NO_FLIES = [3, 11] as const;
const NEXT_FLY = [0.05, 0.5] as const;
const MOST_FLIES = 3;
/** Nobody swats while it goes faster than this, in cm/s, or with its eyes closed. */
const TOO_FAST = 45;
const AWAKE = 0.3;
/** It goes up between these two speeds. */
const RUNS = [70, 120] as const;
/** Hair on end from here on: a fright sends it up too. */
const FRIGHT = 1.12;

export const newHangingTail = (): HangingTail => ({ back: { at: 0, v: 0 }, side: { at: 0, v: 0 }, up: { at: 0, v: 0 }, fly: { at: -SWAT, way: 1, more: 0 } });

const timeOf = (pet: Pet): number => pet.step * STEP;

/** Where its muscles pull it: first out behind, and then the tuft comes round against the flank. */
function swatOf(pet: Pet, { fly }: HangingTail): { back: number; side: number } {
  const part = (timeOf(pet) - fly.at) / SWAT;
  if (part < 0 || part > 1) return { back: 0, side: 0 };
  return { back: Math.sin(part * Math.PI) * 0.75, side: fly.way * Math.sin(part * 2 * Math.PI) * 1.5 };
}

function waitForFlies(pet: Pet, tail: HangingTail): void {
  if (timeOf(pet) < tail.fly.at + SWAT) return;
  const isStillThere = tail.fly.more > 0;
  const more = isStillThere ? tail.fly.more - 1 : Math.floor(chance(pet) * MOST_FLIES);
  const canSwat = !pet.inAir && Math.hypot(pet.vx, pet.vz) < TOO_FAST && pet.eyes.at > AWAKE;
  const [soonest, latest] = isStillThere && canSwat ? NEXT_FLY : NO_FLIES;
  tail.fly = { at: timeOf(pet) + pickBetween(pet, soonest, latest), way: chance(pet) < 0.5 ? -1 : 1, more };
}

/** How far back the hind legs hold it, wherever their heels are. */
function pushedBy(pet: Pet, length: number): number {
  const root = pet.joints[TAIL]!;
  const forward = forwardOf(pet);
  const angles = HIND.map(({ first }) => {
    const down = minus(pet.joints[first + 2]!, root);
    return down[1] < 0 && -down[1] < length ? Math.atan2(-dot(down, forward), -down[1]) : 0;
  });
  return Math.max(0, ...angles);
}

/** With every step the pelvis turns after the leg that goes forward, and the tail goes to the other side. */
function turnedBy(pet: Pet, length: number): number {
  const [one, other] = HIND.map(({ first }) => pet.joints[first + 3]!) as [Vec, Vec];
  return clamp(dot(minus(one, other), forwardOf(pet)) / length, -1, 1) * PELVIS;
}

/** One of its two directions: its weight pulls it to where its muscles want it, and what the hips do leaves it behind. */
function swing(spring: Spring, goal: number, pull: number, left: number): void {
  spring.v += (left * Math.cos(spring.at) - pull * Math.sin(spring.at - goal) - 2 * DAMPING * Math.sqrt(pull) * spring.v) * STEP;
  spring.at = clamp(spring.at + spring.v * STEP, -1.6, 1.6);
}

/** `root`: where its root is going to be after this step. */
export function swingTail(pet: Pet, root: Vec): void {
  const tail = pet.hangingTail;
  if (!tail) return;
  waitForFlies(pet, tail);
  const long = bodyOf(pet).tail.bone * (TAIL_BONES - 1);
  const now = pet.joints[TAIL]!;
  const jerk = scaled(minus(minus(root, now), minus(now, pet.before[TAIL]!)), 1 / STEP ** 2).map((one) => clamp(one, -JERK * GRAVITY, JERK * GRAVITY)) as Vec;
  // The larger it is, the slower it swings.
  const slow = WEIGHT_AT * long * pet.size;
  const pull = Math.max(0.2 * GRAVITY, GRAVITY + jerk[1]) / slow;
  const swat = swatOf(pet, tail);
  swing(tail.back, swat.back, pull, dot(jerk, forwardOf(pet)) / slow);
  swing(tail.side, swat.side + turnedBy(pet, long), pull, -dot(jerk, sideOf(pet)) / slow);
  const least = pushedBy(pet, long);
  if (tail.back.at < least) tail.back.v = Math.max(tail.back.v, (least - tail.back.at) * 14);
  chase(tail.up, Math.max(during(Math.hypot(pet.vx, pet.vz), ...RUNS), pet.fluff.at > FRIGHT ? 1 : 0), 6, 0.7);
}
