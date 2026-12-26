/** The wool of one cat is the wool of every cat. Now and then one of them takes the other's, and it does not ask. */
import { setPlan } from "./ideas";
import { type Pet, type Seeded, chance, pickBetween } from "./pet";
import { isWoolHere } from "./places";
import type { World } from "./surfaces";

/** They have each other's from now on. Each is as large as it was, whoever it belongs to. */
function swapToys(one: Pet, other: Pet): void {
  [one.wool, other.wool] = [other.wool, one.wool];
  one.wool.scale *= other.size / one.size;
  other.wool.scale *= one.size / other.size;
}

const pickFrom = <T>(by: Seeded, all: readonly T[]): T | undefined => all[Math.floor(chance(by) * all.length)];

/** Seconds until one of them wants what is not its own. */
export const wantsOthersIn = (by: Seeded): number => pickBetween(by, 12, 40);

/** One of those who have nothing better to do plays with what is not its own. The other one looks on. False when none of them can. */
export function borrowToy(ready: readonly Pet[], by: Seeded, world: World): boolean {
  const one = pickFrom(by, ready);
  const other = one && pickFrom(by, ready.filter((pet) => pet !== one && pet.wool.is !== null && pet.wool.is === one.wool.is));
  if (!one || !other) return false;
  swapToys(one, other);
  if (!isWoolHere(one, world)) {
    swapToys(one, other);
    return false;
  }
  const { x, y, z } = one.wool;
  setPlan(one, [{ do: "play" }, { do: "play" }]);
  setPlan(other, [{ do: "hark", at: [x, y, z], for: 2.4 }]);
  return true;
}
