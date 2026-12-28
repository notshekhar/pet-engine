/** Hobbies for those who are in no hurry at all: a bath for a capybara, and a tree for a koala. */
import { nearPaw, puff } from "../expressions";
import { pawAt } from "../upright";
import { during } from "../vectors";
import type { Doing } from ".";

/** Seconds from one sigh to the next. */
const SIGHS_EVERY = 6;

/** Up to its belly in warm water. What is on its head has to stay there, so it hardly moves. */
export const soak: Doing = (pet, action, want) => {
  const { t } = action;
  Object.assign(want, { pose: "loaf", isHappy: true, eyes: t % 8 > 6 ? 0.5 : 0, nod: 0.04 + Math.sin(t * 0.9) * 0.02 });
  if (t < (action.next ?? 2)) return;
  action.next = t + SIGHS_EVERY;
  puff(pet, action.isDone ? "..." : "aah");
  action.isDone = true;
};

/** So long it eats, as a part of all the time it has. Then it falls asleep where it is. */
const EATS = 0.5;
/** Leaves first. They make it so tired that it has to hold on to the tree. */
export const hugTree: Doing = (pet, action, want, prop) => {
  const { t } = action;
  const eats = (action.for ?? 14) * EATS;
  prop.done = during(t, 0.8, eats, (part) => part);
  want.pose = "sit";
  if (t < eats) {
    const bites = Math.sin(t * 9);
    Object.assign(want, { eyes: t % 3 > 2.2 ? 0 : 0.8, isHappy: true, mouth: Math.max(0, bites) * 0.25, nod: bites * 0.04 });
    want.paws = [{ leg: nearPaw(pet), quick: 0.1, to: pawAt(pet, nearPaw(pet), [6.4, 0.8 + bites * 0.3, 0.4]) }, { leg: 1 - nearPaw(pet), quick: 0.08, to: [prop.x, prop.floor + 12, prop.z - 1] }];
    if (t < (action.next ?? 1.2)) return;
    action.next = t + 2.4;
    return puff(pet, "munch");
  }
  // Both arms round it, and its head goes down bit by bit.
  const sleeps = during(t, eats, eats + 2);
  Object.assign(want, { eyes: 0.7 * (1 - sleeps), nod: sleeps * -0.2 + Math.sin(t * 1.3) * 0.03, tilt: sleeps * 0.22, lean: sleeps * 0.6 });
  want.paws = [0, 1].map((leg) => ({ leg, quick: 0.07, to: [prop.x + prop.way * 1.5, prop.floor + 11 + leg * 2.5, prop.z + (leg === nearPaw(pet) ? 2.4 : -1)] }));
  if (!action.isDone && sleeps === 1) {
    action.isDone = true;
    puff(pet, "zzz");
  }
};
