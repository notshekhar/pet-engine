/** What each family plays with. Wool is for cats. A dog has a ball. Nobody else would know what to do with either. */
import { type Family, familyOf } from "./families";
import type { Pet } from "./pet";

export type Toy = "wool" | "ball";

const TOYS: Partial<Record<Family, Toy>> = { cat: "wool", bigCat: "wool", dog: "ball" };

export const toyOf = (who: Pick<Pet, "kind">): Toy | null => TOYS[familyOf(who)] ?? null;

/** Each has another colour, and keeps it whoever plays with it. One alone has the first. */
export function colourToys(pets: readonly Pet[]): void {
  const taken = new Set(pets.map(({ wool }) => wool.ink));
  for (const { wool } of pets) {
    if (wool.ink !== null) continue;
    wool.ink = pets.findIndex((_, ink) => !taken.has(ink));
    taken.add(wool.ink);
  }
}
