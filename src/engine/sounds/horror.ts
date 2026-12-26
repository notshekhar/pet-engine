/** A horror film: they huddle and tremble for as long as it is eerie, and the brave one goes to have a look. */
import { setPlan } from "../ideas";
import { type ActionName, type Pet, type Plan, chance, pickBetween } from "../pet";
import { canCome } from "../surprises/cast";
import { type World, roomOf, surfaceAt } from "../surfaces";
import { type Vec, clamp } from "../vectors";
import { OVER_AFTER } from "./heard";
import type { Heard, Listeners } from "./listeners";
import { temperOf } from "../families";

/** They huddle, and hide their eyes. */
export function hearHorror({ hearing, pets, t }: Listeners, { at }: Heard, world: World, stopGames: () => void): void {
  const until = t + OVER_AFTER;
  if (hearing.horror) return void Object.assign(hearing.horror, { at, until });
  stopGames();
  for (const pet of pets) pet.fluff.at = 1.6;
  hearing.horror = { at, until, places: new Map(pets.map((pet) => [pet, placeIn(pets, pet, world)])) };
}

const AFRAID: ReadonlySet<ActionName> = new Set(["cower", "coverEyes"]);
/** First things first. */
const FINISHES: ReadonlySet<ActionName> = new Set(["jump", "flinch", "land", "travel"]);
/** From one to the next when they huddle, in cm. */
const HUDDLED = 32;
/** The brave one goes so far ahead of them to have a look, and comes back faster. */
const GOES_AHEAD = 55;

/** Moves them on while it is eerie. True as long as it is, or as they still answer something else. */
export function beScared({ hearing, pets, t }: Listeners, world: World): boolean {
  const { horror } = hearing;
  if (!horror) return t < hearing.busyUntil;
  if (t > horror.until) {
    hearing.horror = null;
    pets.filter((pet) => canCome(pet) && pet.plan.some(({ do: what }) => AFRAID.has(what))).forEach((pet) => setPlan(pet, [{ do: "hark", at: horror.at, for: 1 }, { do: "shakeOff" }, { do: "rest", pose: "sit", for: 2 }]));
    return false;
  }
  const calm = pets.filter((pet) => canCome(pet) && !pet.plan.some(({ do: what }) => AFRAID.has(what) || FINISHES.has(what)));
  for (const pet of calm) setPlan(pet, scaredPlan(pet, horror.places.get(pet) ?? pet.x, horror.at, world));
  return true;
}

/** Close together with whoever is on the same floor, in the order they are in when it begins. */
function placeIn(pets: readonly Pet[], pet: Pet, world: World): number {
  const here = surfaceAt(world.surfaces, pet.x, pet.floor);
  const huddle = pets.filter((one) => surfaceAt(world.surfaces, one.x, one.floor) === here).sort((one, other) => one.x - other.x);
  const [from, to] = roomOf(pet, world);
  const half = ((huddle.length - 1) * HUDDLED) / 2;
  const middle = clamp(huddle.reduce((sum, { x }) => sum + x, 0) / (huddle.length || 1), Math.min(from + half, to), Math.max(to - half, from));
  return clamp(middle + huddle.indexOf(pet) * HUDDLED - half, from, to);
}

function scaredPlan(pet: Pet, spot: number, at: Vec, world: World): Plan[] {
  const back: Plan = { do: "go", x: spot, pace: "run" };
  const hides: Plan = { do: chance(pet) < (temperOf(pet) === "shy" ? 0.65 : 0.25) ? "coverEyes" : "cower", at, for: pickBetween(pet, 4, 8) };
  if (temperOf(pet) !== "bold") return [back, hides];
  const ahead = clamp(spot + Math.sign(at[0] - spot || 1) * GOES_AHEAD, ...roomOf(pet, world));
  return [{ do: "go", x: ahead }, { do: "hark", at, for: 1.8 }, { do: "flinch", high: 7 }, back, { ...hides, do: "cower" }];
}
