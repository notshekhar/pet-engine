/** What the animals of zoo.ts do: eat grass, roar, stand up on their hind legs, toot. */
import type { Act } from "./actions";
import { YOU, facing, puff, wayOf } from "./expressions";
import { pawAt, onHindLegs } from "./upright";
import { during } from "./vectors";

/** Says it again and again, `every` so many seconds. */
function keepsSaying(pet: Parameters<Act>[0], action: Parameters<Act>[1], word: string, every: number): void {
  if (action.t < (action.next ?? every * 0.6)) return;
  action.next = action.t + every;
  puff(pet, word);
}

/** Its head down in the grass. Now and then it looks up, still chewing. */
const graze: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.4);
  const lasts = action.for ?? 3;
  const isUp = t > lasts - 0.9;
  want.pose = isUp ? "stand" : "graze";
  want.nod = isUp ? 0 : -0.4 + Math.sin(t * 5) * 0.06;
  want.look = isUp ? YOU : null;
  want.mouth = Math.max(0, Math.sin(t * 9)) * (t > 0.7 ? 0.25 : 0);
  want.eyes = isUp ? 1 : 0.7;
  if (!isUp) keepsSaying(pet, action, "munch", 1.5);
  return t > lasts;
};

/** Down into its shoulders, a deep breath, and then all of it. */
const roar: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.7);
  const loud = during(t, 0.7, 0.85) * (1 - during(t, 2.1, 2.4));
  want.pose = t < 0.7 ? "crouch" : "stand";
  want.look = YOU;
  Object.assign(want, { mouth: loud, nod: loud * 0.42, eyes: loud > 0.1 ? 0.1 : 1.1, ears: loud, shake: loud * Math.sin(t * 44) * 0.09, dip: loud * -0.6 });
  if (!action.isDone && t > 0.8) {
    action.isDone = true;
    puff(pet, "ROAAAR!");
  }
  // That should do.
  if (t > 2.8) want.tilt = 0.16;
  return t > 3.8;
};

/** Up on its hind legs, and its front legs run in the air. */
const prance: Act = (pet, action, want) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.4);
  want.eyes = 1.1;
  return onHindLegs(pet, action, want, 1.9, (up) => {
    want.paws = [0, 1].map((leg) => ({ leg, quick: 0.12, to: pawAt(pet, leg, [6 + Math.cos(up * 11 + leg * Math.PI) * 2, -1 + Math.sin(up * 11 + leg * Math.PI) * 2.6, 2]) }));
    want.mouth = during(up, 0.1, 0.25) * (1 - during(up, 1, 1.3)) * 0.8;
    want.nod = 0.16;
    if (action.isDone) return;
    action.isDone = true;
    puff(pet, "neigh!");
  });
};

/** Trunk up: once to see who listens, and once more because it is so good at it. */
const trumpet: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.5);
  const blows = during(t % 1.5, 0.3, 0.5) * (1 - during(t % 1.5, 1, 1.25)) * (t < 3 ? 1 : 0);
  // To the side, so that its trunk can be seen.
  want.look = { x: pet.x + wayOf(pet) * 90, y: pet.floor + 40, z: pet.z + 30 };
  want.isHappy = true;
  Object.assign(want, { nod: blows * 0.35, mouth: blows * 0.7, ears: blows * -0.5, eyes: blows > 0.5 ? 0 : 1 });
  if (t < 3 && t % 1.5 > 0.4 && (action.tries ?? 0) <= Math.floor(t / 1.5)) {
    action.tries = Math.floor(t / 1.5) + 1;
    puff(pet, action.tries === 1 ? "toot!" : "TOOOT!");
  }
  return t > 3.6;
};

/** Sits there with something good between its paws. */
const nibble: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.95);
  want.look = YOU;
  return onHindLegs(pet, action, want, action.for ?? 5, (up) => {
    const bites = Math.sin(up * 13);
    want.paws = [0, 1].map((leg) => ({ leg, quick: 0.12, to: pawAt(pet, leg, [5.6, 2.2 + bites * 0.3, 1.1]) }));
    Object.assign(want, { nod: -0.22 + bites * 0.05, mouth: Math.max(0, bites) * 0.3, eyes: up % 2.6 > 1.9 ? 0 : 0.9, isHappy: true });
    keepsSaying(pet, action, "nom", 2.1);
  });
};

/** How long its head takes to sink, before it notices, and how often that goes well. */
const SINKS_FOR = 2.6;
const NODS = 3;

/** Falls asleep where it sits, wakes up because its head is falling, and has not been asleep at all. The third time it lets it happen. */
const nodOff: Act = (pet, action, want) => {
  const { t } = action;
  if (t === 0) pet.yawGoal = facing(wayOf(pet), 0.85);
  const count = Math.floor(t / SINKS_FOR);
  const sinks = during(t % SINKS_FOR, 0.2, SINKS_FOR - 0.35);
  const isAsleep = count >= NODS;
  Object.assign(want, { pose: "sit", nod: isAsleep ? -0.5 : sinks * -0.5, lean: isAsleep ? 1 : sinks, tilt: isAsleep ? 0.3 : sinks * 0.3, eyes: isAsleep ? 0 : 0.7 * (1 - sinks) });
  if (count > 0 && !isAsleep && t % SINKS_FOR < 0.3) want.eyes = 1.25;
  if (isAsleep) keepsSaying(pet, action, "z", 1);
  return t > SINKS_FOR * NODS + 3.5;
};

/** Goes in, closes the door, and has a look now and then whether it is worth coming out. */
const tuck: Act = (_pet, action, want) => {
  const { t } = action;
  const lasts = action.for ?? 4;
  const peeks = t > 1.6 && t % 1.9 < 0.7;
  Object.assign(want, { pose: t < lasts - 0.8 ? "tuck" : "loaf", look: peeks ? YOU : null, eyes: peeks || t > lasts - 0.8 ? 0.9 : 0 });
  return t > lasts;
};

export const ZOO_TRICKS = { graze, roar, prance, trumpet, nibble, nodOff, tuck };
