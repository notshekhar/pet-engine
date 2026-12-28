/** Where a pet could go from where it is, and what lies there. */
import { type Pet, pickBetween } from "./pet";
import { type Surface, type World, jumpTo, roomOf, surfaceAt } from "./surfaces";
import { bottomAt } from "./screens";
import { woolSize } from "./thread";

/** So many places it thinks of when it is not alone. It goes to the one with the most room round it. */
const THINKS_OF = 4;

/** How far it is to the nearest of the others up here. */
const roomRound = ({ others, floor }: Pet, x: number): number => Math.min(...others.filter((other) => Math.abs(other.floor - floor) < SAME_HEIGHT).map((other) => Math.abs(other.x - x)));
const SAME_HEIGHT = 1;

/** A place to walk to: at least `least` cm away if there is room, at most `most`. */
export function somewhere(pet: Pet, world: World, least: number, most = Infinity): number {
  const [from, to] = roomOf(pet, world);
  const places = Array.from({ length: pet.others.length ? THINKS_OF : 1 }, () => pickBetween(pet, Math.max(from, pet.x - most), Math.min(to, pet.x + most)));
  const x = places.reduce((best, place) => (roomRound(pet, place) > roomRound(pet, best) ? place : best));
  if (Math.abs(x - pet.x) > least) return x;
  return pet.x < (from + to) / 2 ? Math.min(to, pet.x + least) : Math.max(from, pet.x - least);
}

export const isUpHigh = (pet: Pet, world: World): boolean => !world.depth && pet.floor > bottomAt(world, pet.x, pet.floor) + 4;

/** The end of what it stands on that is nearer. */
export function endOf(pet: Pet, world: World): number {
  const [from, to] = roomOf(pet, world);
  return pet.x > (from + to) / 2 ? to : from;
}

/** It can jump there, and get away from there again: or sooner or later all of them sit on the highest window. */
export function canVisit(pet: Pet, world: World, there: Surface): boolean {
  const way = jumpTo(pet, world, there);
  if (!way) return false;
  const onceThere = { ...pet, x: way.x, floor: there.y };
  return world.surfaces.some((surface) => surface !== there && jumpTo(onceThere, world, surface));
}

/** Surfaces it can go to from here. */
export function otherSurfaces(pet: Pet, world: World): Surface[] {
  const here = surfaceAt(world.surfaces, pet.x, pet.floor);
  return world.surfaces.filter((surface) => surface !== here && canVisit(pet, world, surface));
}

/** How much of a surface there is for each, if this one is there too, in cm. */
export function shareOf({ others }: Pet, { from, to, y }: Surface): number {
  const there = others.filter(({ x, floor }) => Math.abs(floor - y) < SAME_HEIGHT && x >= from && x <= to);
  return (to - from) / (there.length + 1);
}

/** What the wool lies on, if it lies on anything. */
export const surfaceOfWool = ({ wool }: Pet, { surfaces }: World): Surface | undefined => (wool.is ? surfaceAt(surfaces, wool.x, wool.y - woolSize(wool), 0) : undefined);

export const isWoolHere = (pet: Pet, world: World): boolean => {
  const under = surfaceOfWool(pet, world);
  return under !== undefined && under === surfaceAt(world.surfaces, pet.x, pet.floor);
};
