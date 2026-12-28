/** Who has time for the others, and where it is. */
import { isFree } from "./ideas";
import type { ActionName, Pet } from "./pet";
import type { Stage } from "./scenes";
import { type Surface, type World, roomOf, surfaceAt } from "./surfaces";

/** What a pet can be called away from. A jump, a butterfly or its wool it finishes first. */
const CAN_WAIT: ReadonlySet<ActionName> = new Set(["go", "rest", "sniff", "groom", "scratch", "knead", "lookOut", "meow", "sploot", "yawn", "play", "stalk", "listenIn"]);

const isBusyWithSomething = ({ hasWool, butterfly, box, prop, bubbles }: Pet): boolean => hasWool || butterfly !== null || box !== null || prop !== null || bubbles.length > 0;

/** It would come if somebody called it. */
export const isReady = (pet: Pet): boolean => !pet.mate && !pet.isPerched && isFree(pet) && pet.mood !== "calling" && !isBusyWithSomething(pet) && pet.plan[0] !== undefined && CAN_WAIT.has(pet.plan[0].do);

export const surfaceOf = (pet: Pet, { surfaces }: World): Surface | undefined => surfaceAt(surfaces, pet.x, pet.floor);

export function stageOf(pet: Pet, world: World): Stage {
  const [from, to] = roomOf(pet, world);
  return { from, to };
}
