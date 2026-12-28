/**
 * Held by the scruff of its neck. Nothing is stiff then: every bone hangs from the one before it, like a pendulum, and its
 * muscles only suggest a direction. So the back sags, the legs dangle and come after the hand late, and a heavy animal swings
 * slower than a small one.
 */
import { bodyOf } from "./animals";
import type { LoosePet } from "./momentum";
import { CHEST, EAR_A, EAR_B, GRAVITY, HEAD, HIP, JOINTS, LEG, LEGS, MIDDLE, NECK, STEP, TAIL, TIP_A, TIP_B } from "./skeleton";
import type { Axes } from "./turning";
import { UP, type Vec, add, clamp, dot, minus, mix, scaled, size, unit } from "./vectors";

/** A joint and the one it hangs from, from the hand down. The tail comes last, and by itself (tail.ts). */
const HANGS_FROM: readonly (readonly [joint: number, from: number])[] = [
  [CHEST, NECK], [MIDDLE, CHEST], [HIP, MIDDLE], [HEAD, NECK], [EAR_A, HEAD], [TIP_A, EAR_A], [EAR_B, HEAD], [TIP_B, EAR_B], [TAIL, HIP],
  ...LEG.flatMap(({ front, first }): [number, number][] => [[first, front ? CHEST : HIP], [first + 1, first], [first + 2, first + 1], [first + 3, first + 2]]),
];

/** How much of the way to where its muscles want it a joint goes in a step. Less than 0.01 is about as weak as its own weight. */
const LIMP: readonly number[] = Array.from({ length: JOINTS }, (_, i) => {
  if (i === HEAD) return 0.02;
  if (i <= NECK) return 0.016;
  if (i < LEGS) return 0.3;
  return [0.3, 0.003, 0.003, 0.008][(i - LEGS) % 4]!;
});
/** Legs that kick, and legs that are pulled in under a shell, are held by muscles again. */
const KICKING = 0.05;
const TUCKED = 0.3;
/** What the skin and the joints take from a swing, as a part of its speed in a second. */
const RUBS = { back: 13, legs: 5 } as const;
/** However hard it is jerked about, a bone gets no further than this from how it hangs, in radians: a back does not fold over the head. */
const BENDS = { back: 1.15, legs: 1.9 } as const;
/** In this time, in seconds, bones that were pushed together while it stood get their length. */
const STRAIGHTENS = 0.2;

function pullOf(pet: LoosePet, joint: number): number {
  const isBone = joint >= LEGS && (joint - LEGS) % 4 > 0;
  const limp = LIMP[joint]! / pet.size;
  return isBone ? mix(mix(limp, KICKING, clamp(pet.loose.kick.at, 0, 1)), TUCKED, clamp(pet.loose.tuck.at, 0, 1)) : limp;
}

/** A direction, but no further than `most` from another. */
function within(way: Vec, rest: Vec, most: number): Vec {
  const cos = dot(way, rest);
  if (cos > Math.cos(most)) return way;
  return add(scaled(rest, Math.cos(most)), unit(add(way, rest, -cos)), Math.sin(most));
}

/** What is large falls slower for its size. In its own cm that is less of a pull. */
export function hangLighter(pet: LoosePet): void {
  const lifts = GRAVITY * STEP ** 2 * (1 - 1 / pet.size);
  pet.joints = pet.joints.map((joint) => add(joint, UP, lifts));
}

/** Moves every joint from the hand down. `goals`: how it would hang without weight or speed, wherever that is. */
export function dangle(pet: LoosePet, goals: readonly Vec[]): void {
  const { joints, before, loose } = pet;
  const rubs = STEP / Math.sqrt(pet.size);
  const straight = clamp(loose.t / STRAIGHTENS, 0, 1);
  for (const [joint, from] of HANGS_FROM) {
    const bone = minus(goals[joint]!, goals[from]!);
    const now = minus(joints[joint]!, joints[from]!);
    const swings = minus(now, minus(before[joint]!, before[from]!));
    const part = joint < LEGS ? "back" : "legs";
    const pulled = add(add(now, minus(bone, now), pullOf(pet, joint)), swings, -rubs * RUBS[part]);
    joints[joint] = add(joints[from]!, within(unit(pulled), unit(bone), BENDS[part]), mix(size(now), size(bone), straight));
  }
}

/** A shape, turned, with its neck at 0. */
export const turnedShape = (shape: readonly Vec[], [ahead, up, side]: Axes): Vec[] => shape.map((place) => {
  const [x, y, z] = minus(place, shape[NECK]!);
  return add(add(scaled(ahead, x), up, y), side, z);
});

/** A neck longer than a cat's hangs over, and more so the longer it is. */
export const droops = (pet: LoosePet): number => pet.loose.slack.at * clamp((bodyOf(pet).neck - 1) / 1.2, 0, 1);

/** Let go, its muscles find it again little by little: this much of them pulls at first. */
export const gripOf = ({ loose }: LoosePet): number => mix(1, 0.12, clamp(loose.slack.at, 0, 1));
