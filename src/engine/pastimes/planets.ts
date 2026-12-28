/** What an elder from Oren does with its long hands: it waits for a flower, and it does not get a fire to burn. */
import { YOU, puff } from "../expressions";
import { during } from "../vectors";
import type { Doing } from ".";
import { holdAt } from "./indoors";

/** Seconds until the seed is in the ground. After that it takes as long as it takes. */
const PLANTS_UNTIL = 2.4;
/** It is in bloom so many seconds before the end. */
const BLOOMS_BEFORE = 3.6;

/** In goes the seed, the earth is patted down, and then it lies there and does not take its eyes off it. */
export const waitForFlower: Doing = (pet, action, want, prop) => {
  const { t } = action;
  const blooms = (action.for ?? 14) - BLOOMS_BEFORE;
  prop.done = during(t, PLANTS_UNTIL + 0.8, blooms, (part) => part);
  want.look = { x: prop.x, y: prop.floor + 2 + prop.done * 13, z: prop.z + 12 };
  if (t < PLANTS_UNTIL) {
    want.pose = "crouch";
    return holdAt(pet, want, [7, -3 + Math.max(0, Math.sin(t * 9)) * 2.2, 0.4], 0.14);
  }
  Object.assign(want, { pose: "loaf", eyes: t % 5 > 4.2 ? 0.2 : 0.95, tilt: Math.sin(t * 0.6) * 0.1 });
  if (prop.done < 1) return;
  // It says hello to it with all it has, and makes sure that you have seen it.
  Object.assign(want, { pose: "loaf", look: t - blooms > 1.6 ? YOU : want.look, isHappy: true, mouth: 0.7 + Math.sin(t * 3) * 0.2, eyes: t - blooms > 1.6 ? 1 : 0 });
  if (action.isDone) return;
  action.isDone = true;
  puff(pet, "hooom");
};

/** One try: it rubs its hands until there is a spark, the fire comes, and there it goes. In seconds. */
export const FIRE = { try: 4.6, sparks: 1.5, burns: 2.1, out: 3.1, tries: 3 } as const;
/** How large the fire is after `t` seconds, from 0 to 1. It never gets all the way there. */
export function fireAt(t: number): number {
  if (t > FIRE.try * FIRE.tries) return 0;
  const part = t % FIRE.try;
  // Each time there is a little more hope.
  const most = 0.5 + Math.floor(t / FIRE.try) * 0.2;
  return most * during(part, FIRE.burns, FIRE.out - 0.3) * (1 - during(part, FIRE.out, FIRE.out + 0.16));
}

const GIVES_UP = ["hm.", "hmm.", "hooom..."] as const;

export const lightFire: Doing = (pet, action, want, prop) => {
  const { t } = action;
  const count = Math.floor(t / FIRE.try);
  const part = t % FIRE.try;
  prop.done = fireAt(t);
  Object.assign(want, { pose: part < FIRE.burns && count < FIRE.tries ? "crouch" : "loaf", look: { x: prop.x, y: prop.floor + 3 + prop.done * 8, z: prop.z + 12 } });
  if (count >= FIRE.tries) return void Object.assign(want, { look: YOU, eyes: 0.6, tilt: 0.24 });
  if (part < FIRE.burns) holdAt(pet, want, [7.4, -4 + Math.sin(t * 21) * 1.3, 0.2], 0.2);
  // It holds its breath, and so does whoever looks on.
  else if (part < FIRE.out) Object.assign(want, { eyes: 1.35, mouth: 0.5, isHappy: true });
  else Object.assign(want, { eyes: 0.4, nod: -0.2, tilt: Math.sin(part * 2) * 0.1 });
  if (part < FIRE.out + 0.4 || (action.tries ?? 0) > count) return;
  action.tries = count + 1;
  puff(pet, GIVES_UP[count]!);
};
