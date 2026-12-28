/**
 * Whoever is small enough climbs on a capybara that lies there, and takes a nap. For the one on top its back is a surface
 * like the Dock or a window: it jumps up, stands on it, and falls off when it is taken away.
 */
import { animalOf, bodyOf } from "./animals";
import { doesEver } from "./doings";
import { wayOf } from "./expressions";
import { isEverybodysFriend } from "./families";
import type { Pet, Plan } from "./pet";
import type { Part, PairScene, Stage } from "./scenes";
import type { Surface, World } from "./surfaces";
import { apart } from "./together";
import { clamp } from "./vectors";

/** No larger than a cat, or nearly. A lion would like to, but no. */
const LARGEST = 1.05;
const canSitOn = (one: Pet, other: Pet): boolean => isEverybodysFriend(other) && !isEverybodysFriend(one) && one.size <= LARGEST && doesEver(one, "jump");

/** To each side of its middle, in cm. */
const HALF_A_BACK = 9;
/** Fur gives way. */
const SINKS_IN = 0.2;
/** Over its hips, or it would lie on its face, in cm. */
const TO_THE_REAR = 4;
const seatOf = (pet: Pet): number => pet.x - wayOf(pet) * TO_THE_REAR * pet.size;
const BACK = "back";

/** How high its back is over the floor when it lies there, in cm of the room. */
export function backHeight({ kind, size }: Pick<Pet, "kind" | "size">): number {
  const { poses: { loaf }, lowest } = animalOf(kind).body;
  return ((loaf.hip + loaf.chest) / 2 + lowest - SINKS_IN) * size;
}
const backOf = (pet: Pet): Surface => ({ id: BACK, from: seatOf(pet) - HALF_A_BACK, to: seatOf(pet) + HALF_A_BACK, y: pet.floor + backHeight(pet) });

/** The room as the one on top knows it: with one more place to stand. */
export const withBack = (world: World, below: Pet): World => ({ ...world, surfaces: [...world.surfaces, backOf(below)] });
export const isOnBack = (pet: Pet, below: Pet): boolean => Math.abs(pet.floor - below.floor - backHeight(below)) < 1;

const NAPS_FOR = 7;
/** Longer than all of what the other one does up there. */
const LIES_FOR = 15.5;
const lies = (seconds: number): Plan => ({ do: "rest", pose: "loaf", eyes: 0.35, for: seconds });

function climb([one, other]: readonly Pet[], { from, to }: Stage): Part {
  const down = apart(one!, bodyOf(other!), 6);
  const way = other!.x - from > to - other!.x ? -1 : 1;
  return [
    [
      { do: "jump", to: BACK, x: seatOf(other!), high: 10 }, { do: "rest", pose: "sit", for: 1.2 }, { do: "rest", pose: "loaf", for: 1 },
      { do: "rest", pose: "sleep", eyes: 0, for: NAPS_FOR }, { do: "jump", x: clamp(other!.x + way * down, from, to), high: 6 },
    ],
    [lies(LIES_FOR)],
  ];
}

export const PERCH: PairScene = {
  name: "perch", climbs: true, weight: (one, other) => (canSitOn(one, other) ? 6 : 0),
  parts: [() => [[{ do: "meetUp", near: 3 }], [{ do: "waitFor" }]], () => [[{ do: "waitFor" }], [lies(1.6)]], climb],
};
