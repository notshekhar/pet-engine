/** Where something happens. On several screens it is only on some of them, and only whoever is there has to do with it. */
import type { Pet } from "../pet";
import { type Screen, rowAt, sceneAt } from "../screens";
import type { World } from "../surfaces";

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly cast: readonly Pet[];
}

/** Where most of them are. Null: there is only one place. */
export function pickPlace(pets: readonly Pet[], { screens }: World): Place | null {
  if (!screens) return null;
  const spots = pets.map((pet) => ({ pet, x: pet.x, y: pet.floor, row: rowAt(screens, pet.x, pet.floor)[0] }));
  const castOn = (row: Screen | undefined): readonly Pet[] => spots.filter((spot) => spot.row === row).map(({ pet }) => pet);
  const { x, y, row } = spots.reduce((best, one) => (castOn(one.row).length > castOn(best.row).length ? one : best));
  return { x, y, cast: castOn(row) };
}

export const castAt = (place: Place | null, pets: readonly Pet[]): readonly Pet[] => (place ? pets.filter((pet) => place.cast.includes(pet)) : pets);
export const worldAt = (place: Place | null, world: World): World => (place ? sceneAt(world, place.x, place.y) : world);
