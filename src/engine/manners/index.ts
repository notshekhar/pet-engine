/**
 * Everything an animal does its own way: how it takes fright, what it does when you stroke it, how it is glad, sulks,
 * calls and keeps itself clean. What is not in here it does like everybody else. Those are mostly a cat's ways,
 * so a cat has none of its own.
 */
import type { Act } from "../actions";
import type { PetKind } from "../animals";
import type { ActionName, Pet } from "../pet";
import type { Manners } from "./beats";
import { CAPYBARA } from "./capybara";
import { KOALA } from "./koala";
import { PANDA, RACCOON, RED_PANDA } from "./bears";
import { LION, PANTHER, TIGER } from "./bigCats";
import { DOG, WOLF } from "./dogs";
import { ELEPHANT } from "./elephant";
import { FOX } from "./foxes";
import { COW, GIRAFFE, SHEEP } from "./herd";
import { HORSE, ZEBRA } from "./horses";
import { RABBIT, RAT } from "./nibblers";
import { PIG } from "./pig";

const MANNERS: Partial<Record<PetKind, Manners>> = {
  lion: LION, tiger: TIGER, panther: PANTHER,
  shiba: DOG, corgi: DOG, dachshund: DOG, wolf: WOLF, fox: FOX,
  rabbit: RABBIT, rat: RAT, panda: PANDA, "red-panda": RED_PANDA, raccoon: RACCOON,
  horse: HORSE, zebra: ZEBRA, cow: COW, sheep: SHEEP, giraffe: GIRAFFE, pig: PIG, elephant: ELEPHANT, capybara: CAPYBARA, koala: KOALA,
};

/** Undefined: it does this like everybody else. */
export const mannerOf = ({ kind }: Pick<Pet, "kind">, name: ActionName): Act | undefined => MANNERS[kind]?.[name];
