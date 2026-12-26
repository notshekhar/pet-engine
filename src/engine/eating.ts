/** Eating that takes its time: from the top of a tree, or the same grass once more. */
import type { Act } from "./actions";
import { YOU, facing, puff, wayOf } from "./expressions";

/** Up there are the best leaves, and nobody else gets to them. */
const browse: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.35);
  if (t > 5) {
    want.look = YOU;
    want.mouth = Math.max(0, Math.sin(t * 9)) * 0.2;
    return t > 6.2;
  }
  // It pulls at a twig, and the twig lets go.
  const pulls = Math.sin(t * 2.6);
  Object.assign(want, { pose: "alert", look: { x: pet.x + wayOf(pet) * 70, y: pet.floor + 110, z: pet.z + 14 }, eyes: 0.7, nod: 0.12 + pulls * 0.12, tilt: pulls * 0.1, lean: pulls * 0.4, mouth: Math.max(0, Math.sin(t * 8)) * 0.35 });
  if (t > (action.next ?? 1)) {
    action.next = t + 1.8;
    puff(pet, "chomp");
  }
  return false;
};

/** From one side of its mouth to the other, and it looks as if it thought about something. */
const chewCud: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.6);
  const chews = Math.sin(t * 5.4);
  Object.assign(want, { pose: "loaf", eyes: 0.5, tilt: chews * 0.07, nod: 0.02 - Math.abs(chews) * 0.05, mouth: Math.max(0, chews) * 0.22, look: t % 5 > 3.6 ? YOU : { x: pet.x + wayOf(pet) * 80, y: pet.floor + 20, z: pet.z + 40 } });
  if (t > (action.next ?? 1.6)) {
    action.next = t + 3.2;
    puff(pet, "munch");
  }
  return t > (action.for ?? 9);
};

export const EATS = { browse, chewCud };
