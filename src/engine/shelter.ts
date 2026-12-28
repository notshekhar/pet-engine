/** A shell is a house: whoever has one pulls its head and legs in when it is lifted or thrown, and has them out again to land on. */
import { bodyOf } from "./animals";
import { type Body, limb, looseLeg, pairOf } from "./bodies";
import type { LoosePet } from "./momentum";
import { TURNS_WITHIN } from "./righting";
import { LEG } from "./skeleton";
import { type Vec, mix } from "./vectors";

/** The angles of a leg that is folded up under a shell. */
const FOLDED = { front: [1.9, -1.35, 1.7], hind: [-1.9, 1.35, -1.7] } as const;
/** Held, it stays in for this long, in seconds, and then has a look. */
const LOOKS_AFTER = 1.6;
/** So much of its neck is in when all of it is. */
const NECK_IN = 0.9;

/** `lands`: the seconds until it lands. */
export function wantsIn(pet: LoosePet, lands: number): number {
  if (!bodyOf(pet).shell?.hides) return 0;
  if (pet.limp || pet.loose.stun.left) return 1;
  return (pet.hold ? pet.loose.t < LOOKS_AFTER : lands > TURNS_WITHIN) ? 1 : 0;
}

/** How long its neck is right now, as a part of the plain cat's. */
export const neckNow = (pet: LoosePet): number => bodyOf(pet).neck * (1 - NECK_IN * pet.loose.tuck.at);

/** The resting shape with its legs pulled in, by `part`. */
export function legsIn(rest: readonly Vec[], body: Body, shape: LoosePet["loose"]["shape"], part: number): Vec[] {
  const joints = [...rest];
  for (const { first, front } of LEG) {
    const folded = FOLDED[pairOf(front)];
    const angles = looseLeg(shape, front, body.limbs).map((angle, k) => mix(angle, folded[k]!, part));
    joints.splice(first, 4, ...limb(rest[first]!, body.bones[pairOf(front)], angles));
  }
  return joints;
}
