/** Hobbies that only one kind has: a hot bath, and a tree. */
import { YOU, puff } from "../expressions";
import { onHindLegs } from "../upright";
import { during } from "../vectors";
import type { Doing } from ".";

/** Up to its shoulders in hot water, with an orange on its head. Its head keeps still, or it would fall off. */
export const soak: Doing = (pet, action, want) => {
  const { t } = action;
  const isIn = t > 1.4;
  Object.assign(want, { pose: "sit", isHappy: isIn, eyes: isIn ? during(t % 6, 4.6, 4.9) * (1 - during(t % 6, 5.6, 5.9)) * 0.6 : 0.8, look: YOU, nod: 0.02 });
  if (action.isDone || t < 1.6) return;
  action.isDone = true;
  puff(pet, "aaah");
};

/** Seconds it needs to come down from it again. */
const LETS_GO = 2.2;

/** Its arms go round it, and then it is asleep. */
export const holdOnToTree: Doing = (pet, action, want, prop) => {
  const until = (action.for ?? 13) - LETS_GO;
  onHindLegs(pet, action, want, until, (up) => {
    const sleeps = during(up, 1.2, 2.8);
    want.paws = [0, 1].map((leg) => ({ leg, quick: 0.1, to: [prop.x, prop.floor + 15 + leg * 3, prop.z + (leg ? 2.4 : 3.4)] }));
    Object.assign(want, { eyes: 0.8 * (1 - sleeps), nod: -0.24 * sleeps, tilt: prop.way * -0.2 * sleeps, lean: Math.sin(up * 1.2) * 0.25, isHappy: true });
    if (sleeps < 1 || up < (action.next ?? 0)) return;
    action.next = up + 1.3;
    puff(pet, "z");
  });
};
