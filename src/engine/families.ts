/** Who is family of whom, and who is brave and who hides: the same sound, or the same friend, is not the same to all of them. */
import type { PetKind } from "./animals";

export type Temper = "bold" | "plain" | "shy";
/** Animals of one family get about, play and take fright in the same way. What one of them does in a way of its own is in manners/. */
export type Family = "cat" | "bigCat" | "dog" | "fox" | "nibbler" | "bear" | "horse" | "herd" | "pig" | "elephant" | "capybara" | "reptile";

const TEMPERS: Record<PetKind, Temper> = {
  black: "bold", british: "bold", dachshund: "bold", shiba: "bold", lion: "bold", panther: "bold", tiger: "bold", elephant: "bold", wolf: "bold", capybara: "bold",
  ginger: "plain", siamese: "plain", tuxedo: "plain", calico: "plain", corgi: "plain", fox: "plain", horse: "plain", cow: "plain", pig: "plain", raccoon: "plain", koala: "plain", strider: "plain", crestfox: "plain", "thala-glider": "plain", "oren-elder": "plain",
  persian: "shy", munchkin: "shy", rabbit: "shy", "red-panda": "shy", giraffe: "shy", zebra: "shy", rat: "shy", panda: "shy", sheep: "shy", tortoise: "shy", gecko: "shy", "thala-lizard": "shy", quiet: "shy",
};
const FAMILIES: Record<PetKind, Family> = {
  black: "cat", ginger: "cat", siamese: "cat", tuxedo: "cat", calico: "cat", british: "cat", persian: "cat", munchkin: "cat",
  lion: "bigCat", tiger: "bigCat", panther: "bigCat",
  shiba: "dog", corgi: "dog", dachshund: "dog", wolf: "dog",
  fox: "fox", crestfox: "fox", tortoise: "reptile", gecko: "reptile", "thala-lizard": "reptile", "thala-glider": "reptile", quiet: "reptile", rabbit: "nibbler", rat: "nibbler",
  panda: "bear", "red-panda": "bear", raccoon: "bear", koala: "bear", "oren-elder": "bear",
  horse: "horse", zebra: "horse", giraffe: "herd", cow: "herd", sheep: "herd", strider: "herd", pig: "pig", elephant: "elephant", capybara: "capybara",
};

type Who = { readonly kind: PetKind };
export const temperOf = ({ kind }: Who): Temper => TEMPERS[kind];
export const familyOf = ({ kind }: Who): Family => FAMILIES[kind];
/** Large or small, a cat is a cat. */
export const isCat = (who: Who): boolean => familyOf(who) === "cat" || familyOf(who) === "bigCat";
