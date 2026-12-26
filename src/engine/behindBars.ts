/** What a pet does because it is locked in. Everything else it does in there as well. */
import { type Act, speak } from "./actions";
import { bodyOf } from "./animals";
import { YOU, facing, wayOf } from "./expressions";
import { type Action, type Pet, type Plan, pickBetween } from "./pet";
import type { World } from "./surfaces";
import type { Vec } from "./vectors";
import { onHindLegs, pawAt } from "./upright";

/** How quickly paws pull at the bars. Now and then they stop, to see whether anybody comes. */
const RATTLES = 24;
const isPulling = ({ t }: Action): boolean => t > 1.1 && t % 1.7 < 0.95;
/** From -1 to 1: away from you and towards you. */
export const pullOf = (action: Action): number => (isPulling(action) ? Math.sin(action.t * RATTLES) : 0);

/** Up on its hind legs, both paws round the bars in front of you, and pulls. */
const rattle: Act = (pet, action, want) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 1.2);
  want.look = YOU;
  want.eyes = 1.2;
  return onHindLegs(pet, action, want, action.for ?? 3.5, () => {
    const pull = pullOf(action);
    want.lean = pull * 0.9;
    want.nod = pull * 0.07;
    want.ears = 0.35;
    want.paws = [0, 1].map((leg) => ({ leg, quick: 0.05, to: pawAt(pet, leg, holdsAt(pull)) }));
    if (!isPulling(action)) speak(pet, action, want, bodyOf(pet).voice);
  });
};
const holdsAt = (pull: number): Vec => [7 + pull * 0.8, 1.5, 3.4];

export const LOCKED_IN = { rattle };

export const cageIdeas = (pet: Pet, { isCage }: World): [name: "rattle", weight: number, plan: () => readonly Plan[]][] =>
  isCage ? [["rattle", 2.2, () => [{ do: "rattle", for: pickBetween(pet, 3, 6) }]]] : [];
