/**
 * Up is easy, down is not: at the edge of something high a pet stops, looks down, feels for the floor with a paw, and
 * nearly jumps. Some turn back and think about it for a while. If there is something half way down, it goes by that.
 */
import type { Act } from "./actions";
import { YOU, facing, nearPaw, puff } from "./expressions";
import { type Pet, type Plan, chance, pickBetween } from "./pet";
import { type Temper, temperOf } from "./sounds/temper";
import { type Surface, type World, jumpTo, roomOf } from "./surfaces";
import { clamp } from "./vectors";

/** A drop as deep as this, in cm, is nothing: three times as high as a cat. From the second on it is as bad as can be. */
const NOTHING = 75;
const TERRIBLE = 240;
const FEARS: Record<Temper, number> = { bold: 0.55, plain: 1, shy: 1.4 };

/** How afraid it is of a jump that far down, from 0 to 1. */
export const fearOf = (pet: Pet, drop: number): number => clamp(((drop - NOTHING) / (TERRIBLE - NOTHING)) * FEARS[temperOf(pet)], 0, 1);

/** Something on the way down to `target` that makes the deepest of the jumps less deep. */
function stepDown(pet: Pet, world: World, target: Surface): Surface | null {
  const deepest = (via: Surface): number => Math.max(pet.floor - via.y, via.y - target.y);
  const leadsThere = (via: Surface): boolean => {
    if (via.y >= pet.floor || via.y <= target.y) return false;
    const way = jumpTo(pet, world, via);
    return way !== null && jumpTo({ ...pet, x: way.x, floor: via.y }, world, target) !== null;
  };
  return world.surfaces.filter(leadsThere).reduce<Surface | null>((best, via) => (best && deepest(best) <= deepest(via) ? best : via), null);
}

/** What it does before it jumps down to `target` from `edge`. Null: it just jumps. */
export function wayDown(pet: Pet, world: World, target: Surface, edge: number): readonly Plan[] | null {
  const fear = fearOf(pet, pet.floor - target.y);
  if (!fear) return null;
  const via = stepDown(pet, world, target);
  if (via) return [{ do: "travel", to: via.id }, { do: "travel", to: target.id }];
  // It has made up its mind there: then it goes without another thought.
  return [{ do: "go", x: edge }, { do: "dare", to: target.id }, { do: "travel", to: target.id, pace: "run" }, ...(fear > SHAKEN ? [{ do: "shakeOff" } as const] : [])];
}
/** More afraid than that, it has to shake it off when it is down. */
const SHAKEN = 0.4;

/** So likely it turns back when it is as afraid as can be, and so often at most: nobody stays up there for ever. */
const TURNS_BACK = 0.75;
const LOSES_NERVE = 2;
/** Seconds that it needs: looks down, feels with a paw, nearly jumps, and asks you. The more afraid, the more of it. */
const LOOKS = { least: 0.7, most: 1.5 } as const;
const FEELS = 1.3;
const NEARLY = 0.6;
const ASKS = 1.2;
/** From here on it does all of these, and not only looks. */
const FEELS_FROM = 0.2;
const NEARLY_FROM = 0.5;

const dare: Act = (pet, action, want, world) => {
  const target = world.surfaces.find(({ id }) => id === action.to);
  const way = target && jumpTo(pet, world, target);
  if (!target || !way) return true;
  const side = Math.sign(way.x - pet.x) || 1;
  if (action.t === 0) pet.yawGoal = facing(side, 0.3);
  const fear = fearOf(pet, pet.floor - target.y);
  const looks = LOOKS.least + (LOOKS.most - LOOKS.least) * fear;
  const feels = looks + (fear > FEELS_FROM ? FEELS : 0);
  const nearly = feels + (fear > NEARLY_FROM ? NEARLY : 0);
  const { t } = action;
  Object.assign(want, { pose: "crouch", isAfraid: true, ears: 0.35 + fear * 0.5, eyes: 1.2, look: { x: pet.x + side * 30, y: pet.floor - 60, z: pet.z + 14 } });
  if (t < looks) want.nod = -0.12 * Math.sin((t / looks) * Math.PI);
  else if (t < feels) want.paws = [{ leg: nearPaw(pet), quick: 0.09, to: [pet.x + side * OVER_EDGE, pet.floor - 2.5 - Math.sin(((t - looks) / FEELS) * Math.PI * 3) * 3, pet.z + 2] }];
  // Gathers itself, and lets it be.
  else if (t < nearly) Object.assign(want, { pose: "load", wiggle: Math.sin(t * 24) * 1.4 });
  else if (nearly > feels) Object.assign(want, { look: YOU, tilt: 0.24 });
  if (t < nearly + (nearly > feels ? ASKS : 0)) return false;
  if (pet.turnedBack < LOSES_NERVE && chance(pet) < fear * TURNS_BACK) turnBack(pet, world, side);
  else pet.turnedBack = 0;
  return true;
};
/** So far from the middle of its body the edge is, and a little more, in cm. */
const OVER_EDGE = 16;

const NO = ["nope", "too high", "maybe later"] as const;

/** Away from the edge, and then it says so. */
function turnBack(pet: Pet, world: World, side: number): void {
  pet.turnedBack++;
  puff(pet, NO[Math.floor(chance(pet) * NO.length)]!);
  const x = clamp(pet.x - side * pickBetween(pet, 30, 55), ...roomOf(pet, world));
  const plan: readonly Plan[] = [...(pet.hasWool ? [{ do: "putDown" } as const] : []), { do: "go", x }, { do: "rest", pose: "sit", for: pickBetween(pet, 2, 4) }, { do: "meow" }];
  pet.plan = plan.map((one) => ({ ...one, t: 0 }));
}

export const UP_HIGH = { dare };
