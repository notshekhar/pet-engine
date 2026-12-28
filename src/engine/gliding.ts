/** Wings that are too small to fly with. They lie on its back, open when it has no floor under it, and it sails down on them. */
import { bodyOf } from "./animals";
import { type LoosePet, shove, speedOf } from "./momentum";
import { type Pet, type Want, chase } from "./pet";
import { GRAVITY, STEP } from "./skeleton";

/** How fast it comes down at most, in cm a second. Undefined: it has no wings, and falls. */
export const sinksOf = (pet: Pick<Pet, "kind" | "unit">): number | undefined => bodyOf(pet).wings?.sinks;

/** The speed of a part of its body, up or down, that its wings leave it. On its feet they do nothing. */
export const sinksWith = (pet: Pet, vy: number): number => (pet.inAir ? Math.max(vy, -(sinksOf(pet) ?? Infinity)) : vy);

/** How quickly wings brake whoever falls faster than they carry, and how much of its way along they take, for every second. */
const BRAKES = { fall: 7, along: 0.7 } as const;

/** The same for one that was thrown: they pull on all of it alike, so it can still turn round as it falls. */
export function sail(pet: LoosePet): void {
  const sinks = sinksOf(pet);
  if (sinks === undefined || pet.loose.touched) return;
  const open = Math.min(1, pet.wings.at);
  const [along, up] = speedOf(pet);
  const lift = up < -sinks ? GRAVITY + (-sinks - up) * BRAKES.fall : 0;
  shove(pet, [-along * BRAKES.along * open * STEP, lift * open * STEP, 0]);
}

/** Held up by its neck it lets them hang half open. */
const HANGING = 0.4;

function openAs(pet: Pet, { wings = 0 }: Want): number {
  if (!bodyOf(pet).wings) return 0;
  if (pet.hold?.what === "pet") return HANGING;
  return pet.inAir || (pet.loose && !pet.loose.touched) ? 1 : wings;
}

export const moveWings = (pet: Pet, want: Want): void => chase(pet.wings, openAs(pet, want), pet.inAir || pet.loose ? 20 : 9, 0.8);
