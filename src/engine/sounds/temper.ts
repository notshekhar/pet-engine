/** Who is brave, who hides, and who is family of whom: the same sound is not the same to all of them. */
import type { PetKind } from "../animals";

export type Temper = "bold" | "plain" | "shy";
export type Family = "cat" | "dog" | "rabbit" | "fox" | "redPanda";

const TEMPERS: Record<PetKind, Temper> = {
  black: "bold", british: "bold", dachshund: "bold", shiba: "bold",
  ginger: "plain", siamese: "plain", tuxedo: "plain", calico: "plain", corgi: "plain", fox: "plain",
  persian: "shy", munchkin: "shy", rabbit: "shy", "red-panda": "shy",
};
const NO_CATS: Partial<Record<PetKind, Family>> = { shiba: "dog", corgi: "dog", dachshund: "dog", rabbit: "rabbit", fox: "fox", "red-panda": "redPanda" };

export const temperOf = ({ kind }: { readonly kind: PetKind }): Temper => TEMPERS[kind];
export const familyOf = ({ kind }: { readonly kind: PetKind }): Family => NO_CATS[kind] ?? "cat";
