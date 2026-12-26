/** Two that stand in each other's way, and how they get out of it. */
import { setPlan } from "./ideas";
import { inOwnUnits } from "./ownUnits";
import type { Pet } from "./pet";
import { somewhere } from "./places";
import { isReady, stageOf, surfaceOf } from "./ready";
import type { World } from "./surfaces";

export interface Crowding {
  /** Seconds that they have been standing in each other. */
  crowded: number;
}

/** Nearer than this, from middle to middle, is too near for two cats that have nothing to do with each other. */
const TOO_CLOSE = 42;
/** They may well walk past each other, or stop for a look. */
const CROWDED_AFTER = 1.5;

const STEPS_ASIDE = 80;
/** After a game each goes its own way, at least this far, in cm. */
const PARTS_BY = 70;

/** They have seen enough of each other for now. */
export const goOwnWay = (pet: Pet, world: World): void => inOwnUnits(pet, (own) => setPlan(pet, [{ do: "go", x: somewhere(pet, own.world(world), PARTS_BY) }]));

/** Two that came to rest in the same place: one that has nothing better to do goes somewhere else. Looked at every so many seconds. */
export function makeRoom(one: Pet, other: Pet, crowding: Crowding, seconds: number, world: World): void {
  const size = (one.size + other.size) / 2;
  const isCrowded = surfaceOf(one, world) === surfaceOf(other, world) && Math.abs(one.x - other.x) < TOO_CLOSE * size && Math.abs(one.vx) + Math.abs(other.vx) < 10;
  crowding.crowded = isCrowded ? crowding.crowded + seconds : 0;
  if (crowding.crowded < CROWDED_AFTER) return;
  // Nobody is woken for it.
  const goes = [one, other].find((pet) => isReady(pet) && pet.plan[0]!.eyes !== 0);
  if (!goes) return;
  const stays = goes === one ? other : one;
  const { from, to } = stageOf(goes, world);
  const way = goes.x >= stays.x ? 1 : -1;
  const x = [stays.x + STEPS_ASIDE * size * way, stays.x - STEPS_ASIDE * size * way].find((place) => place >= from && place <= to);
  if (x === undefined) return;
  crowding.crowded = 0;
  setPlan(goes, [{ do: "go", x }]);
}
