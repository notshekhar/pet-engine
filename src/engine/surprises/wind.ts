/** Moving air. Every joint is dragged along by the air where it is, so a pet in a whirl turns and tumbles by itself. */
import { goLoose } from "../loose";
import type { Pet } from "../pet";
import { GRAVITY, STEP } from "../skeleton";
import { UP, type Vec, add, minus, scaled } from "../vectors";

/** How fast the air is at a point, in cm a second. */
export type Wind = (at: Vec) => Vec;

/** How much of the difference between its speed and the air's something loses in a second. */
const DRAG = 7;
/** Air that goes up this fast holds a pet where it is. */
export const HOLDS_UP = GRAVITY / DRAG;

/** In its own units each of them falls the same, so in the room a large one falls faster. The wind takes that off, and carries an elephant like a cat. */
const liftFor = ({ size }: Pet): number => (size - 1) * GRAVITY * STEP;

/** The wind has it, off the floor. It stays loose for as long as `blow` is called for it in every step, and then it falls and lands as ever. */
export function blow(pet: Pet, wind: Wind): void {
  if (!pet.loose) {
    Object.assign(pet, { mate: null, spell: null, limp: 0, taps: [], hasWool: false, box: null, prop: null, purr: 0, plan: [{ do: "land", t: 0 }] });
    goLoose(pet, "fall");
    pet.fluff.at = 1.9;
  }
  pet.loose!.blownAt = pet.step;
  pet.before = pet.before.map((before, i) => {
    const joint = pet.joints[i]!;
    const faster = add(scaled(minus(wind(joint), scaled(minus(joint, before), 1 / STEP)), DRAG * STEP), UP, liftFor(pet));
    return add(before, faster, -STEP);
  });
}

export function blowWool(pet: Pet, wind: Wind): void {
  const { wool } = pet;
  const [x, y, z] = wind([wool.x, wool.y, wool.z]);
  wool.vx += (x - wool.vx) * DRAG * STEP;
  wool.vy += (y - wool.vy) * DRAG * STEP + liftFor(pet);
  wool.vz += (z - wool.vz) * DRAG * STEP;
  wool.still = 0;
}
