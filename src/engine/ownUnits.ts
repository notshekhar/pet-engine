/**
 * An elephant is larger than a cat. Everything a pet does was worked out in cm for something about as large as a cat, so
 * each of them moves, and is drawn, in units of its own, in which the room around it is smaller or larger. In between, when
 * it stands in the room with the others, all of it is in the room's cm.
 */
import type { Action, Look, Pet, Spring } from "./pet";
import type { World } from "./surfaces";
import { type Vec, scaled } from "./vectors";

/** The room as something sees it for which a cm is `by` times as long. */
const worldIn = (world: World, by: number): World => ({
  ...world, left: world.left * by, right: world.right * by, top: world.top * by, depth: world.depth * by,
  ...(world.screens && { screens: world.screens.map(({ left, right, bottom, top }) => ({ left: left * by, right: right * by, bottom: bottom * by, top: top * by })) }),
  surfaces: world.surfaces.map((surface) => ({ ...surface, from: surface.from * by, to: surface.to * by, y: surface.y * by, ...(surface.walls !== undefined && { walls: surface.walls * by }) })),
});

/** Multiplies whatever of these a thing has. */
function stretch<Key extends string>(thing: { [K in Key]: number }, keys: readonly Key[], by: number): void {
  for (const key of keys) thing[key] = (thing[key] * by) as (typeof thing)[Key];
}
const stretchSpring = (spring: Spring, by: number): void => stretch(spring, ["at", "v"], by);

const lookIn = (look: Look, by: number): Look => (look.isBeside ? look : { x: look.x * by, y: look.y * by, z: look.z * by });

function stretchAction(action: Action, by: number): Action {
  if (action.x !== undefined) action.x *= by;
  if (action.glance) action.glance = lookIn(action.glance, by);
  return action.at ? { ...action, at: scaled(action.at, by) } : action;
}

function stretchBody(pet: Pet, by: number): void {
  const all = (points: readonly Vec[]): Vec[] => points.map((point) => scaled(point, by));
  stretch(pet, ["lane", "x", "vx", "z", "vz", "floor"], by);
  for (const girdle of [pet.hip, pet.chest]) stretch(girdle, ["y", "vy"], by);
  stretchSpring(pet.head.height, by);
  for (const leg of pet.legs) Object.assign(leg, { at: scaled(leg.at, by), from: scaled(leg.from, by) });
  pet.joints = all(pet.joints);
  pet.before = all(pet.before);
  if (pet.ease) pet.ease.off = all(pet.ease.off);
  const { wool } = pet;
  stretch(wool, ["x", "y", "z", "vx", "vy", "vz", "floor"], by);
  wool.spin = [wool.spin[0] * by, wool.spin[1] * by];
  wool.thread = all(wool.thread);
  wool.threadBefore = all(wool.threadBefore);
}

/** What it knows, wants and has with it. */
function stretchMind(pet: Pet, by: number): void {
  const { hold, carry, point, mate, goal, voice, butterfly, box, prop } = pet;
  if (hold) {
    stretch(hold, ["x", "y", "vx", "vy"], by);
    for (const spot of [hold.to, hold.lag]) stretch(spot, ["x", "y"], by);
  }
  if (carry) stretch(carry, ["dx", "dz"], by);
  stretch(point, ["x", "z", "wasX", "far"], by);
  for (const turn of point.turns) turn.far *= by;
  pet.plan = pet.plan.map((action) => stretchAction(action, by));
  pet.puffs = pet.puffs.map((puff) => ({ ...puff, x: puff.x * by, y: puff.y * by, z: puff.z * by }));
  pet.bubbles = pet.bubbles.map((bubble) => ({ ...bubble, at: scaled(bubble.at, by), radius: bubble.radius * by }));
  if (mate) pet.mate = { ...mate, x: mate.x * by, vx: mate.vx * by, reach: mate.reach * by, head: scaled(mate.head, by) };
  pet.others = pet.others.map(({ x, floor }) => ({ x: x * by, floor: floor * by }));
  if (goal) pet.goal = { x: goal.x * by, look: scaled(goal.look, by) };
  if (voice) voice.at = scaled(voice.at, by);
  if (butterfly) Object.assign(butterfly, { at: scaled(butterfly.at, by), speed: scaled(butterfly.speed, by) });
  if (box) pet.box = { ...box, x: box.x * by, z: box.z * by, floor: box.floor * by };
  if (prop) pet.prop = { ...prop, x: prop.x * by, z: prop.z * by, floor: prop.floor * by, v: prop.v * by };
}

/** From here on it is measured in this (`Pet.unit`). */
export function measureIn(pet: Pet, unit: number): void {
  const by = unit / pet.unit;
  stretchBody(pet, by);
  stretchMind(pet, by);
  pet.unit = unit;
}

/** Turns what is measured in the room's cm into a pet's own. */
export interface Own {
  readonly cm: (length: number) => number;
  readonly world: (world: World) => World;
}
const SAME: Own = { cm: (length) => length, world: (world) => world };

/** Does something with a pet in its own units. All the numbers in its movements were made for those. */
export function inOwnUnits<Result>(pet: Pet, act: (own: Own) => Result): Result {
  if (pet.unit === 1) return act(SAME);
  measureIn(pet, 1);
  const result = act({ cm: (length) => length / pet.size, world: (world) => worldIn(world, 1 / pet.size) });
  measureIn(pet, pet.size);
  return result;
}
