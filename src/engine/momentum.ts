/** How a loose pet moves as a whole. It has no speed of its own: that is in where its joints were a step ago. */
import type { Loose, Pet } from "./pet";
import { STEP, middleOfWeight } from "./skeleton";
import { type Vec, add, cross, minus, scaled } from "./vectors";

/** A pet that is loose right now. */
export type LoosePet = Pet & { loose: Loose };

export const speedOf = (pet: Pet): Vec => scaled(middleOfWeight(pet.joints.map((joint, i) => minus(joint, pet.before[i]!))), 1 / STEP);

/** Gives every joint the same extra speed. */
export const shove = (pet: Pet, speed: Vec): void => { pet.before = pet.before.map((joint) => add(joint, speed, -STEP)); };

/** Changes how the whole pet spins, by `share` of the way to `spin`. */
export function spinTo(pet: LoosePet, spin: Vec, share: number): void {
  const change = scaled(minus(spin, pet.loose.spin), share);
  const middle = middleOfWeight(pet.joints);
  pet.before = pet.before.map((joint, i) => add(joint, cross(change, minus(pet.joints[i]!, middle)), -STEP));
}
