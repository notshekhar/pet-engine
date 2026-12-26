/**
 * A box with an open top. Whoever is in it does not get out by itself, and nobody jumps in: your hand puts them there and
 * takes them out again. What crosses it from side to side ends at its walls.
 */
import type { Pet, Plan } from "./pet";
import { CHEST } from "./skeleton";
import type { Surface, World } from "./surfaces";

/** So much under its floor, in cm, something still counts as in it: it is falling onto it. */
const UNDER = 1;

const isIn = ({ walls, from, to, y: floor }: Surface, x: number, y: number): boolean => walls !== undefined && x > from && x < to && y > floor - UNDER && y < floor + walls;

/** The room at a point: the box round it, or everything else. */
function roomAt(world: World, x: number, y: number): World {
  const pen = world.surfaces.find((surface) => isIn(surface, x, y));
  return pen ? { left: pen.from, right: pen.to, top: world.top, depth: 0, surfaces: [pen] } : world;
}

/** Your hand goes in and out as it likes. */
export const roomOfPet = (pet: Pet, world: World): World =>
  pet.hold?.what === "pet" ? world : roomAt(world, pet.x, pet.loose ? pet.joints[CHEST]![1] : pet.floor);
/** Only your hand takes it out. */
export const isPenned = (pet: Pet, world: World): boolean => roomOfPet(pet, world) !== world;
export const roomRoundWool = ({ wool, hold }: Pet, world: World): World => (hold?.what === "wool" ? world : roomAt(world, wool.x, wool.y));

const isAcross = (pen: Surface, { y }: Surface): boolean => y >= pen.y - UNDER && y < pen.y + pen.walls!;

/** What is left of everything else on both sides of the boxes. The first piece keeps the name, and what comes first stays first. */
export function cutByPens(surfaces: readonly Surface[]): readonly Surface[] {
  const pens = surfaces.filter(({ walls }) => walls !== undefined);
  if (!pens.length) return surfaces;
  const pieces = surfaces.filter(({ walls }) => walls === undefined).flatMap((surface) => {
    const spans = pens.filter((pen) => isAcross(pen, surface)).reduce(
      (open, { from, to }) => open.flatMap(([a, b]): [number, number][] => [[a, Math.min(b, from)], [Math.max(a, to), b]]).filter(([a, b]) => b > a),
      [[surface.from, surface.to]] as [number, number][],
    );
    return spans.map(([from, to], i) => ({ ...surface, id: i ? `${surface.id}|${i}` : surface.id, from, to }));
  });
  return [...pieces, ...pens];
}

/** It would like to see what is out there. */
export const penIdeas = (_pet: Pet, { surfaces }: World): [name: "lookOut", weight: number, plan: () => readonly Plan[]][] =>
  surfaces.length === 1 && surfaces[0]!.walls !== undefined ? [["lookOut", 2.2, () => [{ do: "lookOut" }, { do: "meow" }]]] : [];
