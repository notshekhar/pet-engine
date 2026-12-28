/** What some have on top and others do not: a shell over the back, and a disc in place of a face. */
import type { Coat } from "../engine/animals";
import type { Disc, Shell } from "../engine/bodies";
import { bodyOf } from "../engine/animals";
import { sideOf } from "../engine/frame";
import { headFrame } from "../engine/headFrame";
import type { Pet } from "../engine/pet";
import { CHEST, HEAD, HIP, MIDDLE } from "../engine/skeleton";
import { type Vec, add, cross, minus, scaled, size, unit } from "../engine/vectors";
import { type Camera, look } from "./camera";
import { type Group, type Shape, shape } from "./shapes";

/** The front and the back of a dome are lower than its middle: this much of it. */
const SLOPES = 0.82;
/** How far out its rim is, how far below the spine, and how much longer than that, as parts of the dome. It is lighter. */
const RIM = { out: 0.86, down: 0.42, long: 0.5, tone: -0.7 } as const;

/** So much nearer to us than its middle its shell counts as being, in cm: over its legs, and over a head that is not out in front of it. */
const NEARER = 4.5;
const placeOfShell = (pet: Pet, { cos, sin, yaw }: Camera): Vec => add(pet.joints[MIDDLE]!, [Math.sin(yaw) * cos, sin, Math.cos(yaw) * cos], NEARER);

/** Its head is this far out of its chest, in cm, when its eyes are. */
const EYES_OUT = 4;
/** Nobody sees its face now. */
export function isUnderShell(pet: Pet, camera: Camera): boolean {
  if (!bodyOf(pet).shell) return false;
  const [chest, head] = [pet.joints[CHEST]!, pet.joints[HEAD]!];
  const isIn = size(minus(head, chest)) < EYES_OUT;
  return isIn && look(camera, placeOfShell(pet, camera))[2] > look(camera, placeOfHead(pet))[2];
}
/** Where a head counts as being, to those it covers. */
export const placeOfHead = (pet: Pet): Vec => add(pet.joints[HEAD]!, headFrame(pet).ahead, 2);

/** Over the body and the tops of its legs. The legs come out from under it. */
export function shellGroup(pet: Pet, { dome, high, rim }: Shell, coat: Coat, camera: Camera): Group {
  const [hips, middle, chest] = [pet.joints[HIP]!, pet.joints[MIDDLE]!, pet.joints[CHEST]!];
  const along = unit(minus(chest, hips));
  const side = sideOf(pet);
  const up = cross(side, along);
  const tone = coat.shell ?? 1;
  const top = add(middle, up, high * 1.25);
  const end = (from: Vec): Vec => add(from, up, high * 0.6);
  return {
    name: "shell", at: placeOfShell(pet, camera),
    shapes: [
      shape(end(hips), top, dome * SLOPES, dome, { tone, blend: 1 }),
      shape(top, end(chest), dome, dome * SLOPES, { tone, blend: 1 }),
      ...(rim ? rimOf(add(middle, up, -dome * RIM.down), [along, side], [minus(chest, hips), dome], rim) : []),
    ],
  };
}

/** All the way round, in so many straight pieces. */
const PIECES = 10;
function rimOf(middle: Vec, [along, side]: readonly [Vec, Vec], [spine, dome]: readonly [Vec, number], rim: number): Shape[] {
  const [long, out] = [size(spine) / 2 + dome * RIM.long, dome * RIM.out];
  const at = (turn: number): Vec => add(add(middle, along, Math.cos(turn) * long), side, Math.sin(turn) * out);
  const step = (Math.PI * 2) / PIECES;
  return Array.from({ length: PIECES }, (_, i) => shape(at(i * step), at((i + 1) * step), rim, rim, { tone: RIM.tone, blend: 0.6 }));
}

/** So many strips next to each other make a disc that is one from every side. */
const STRIPS = 15;

/** Tilted like a dish that listens. It opens further when others would open their mouth. */
export function discGroup(pet: Pet, { wide, thick, tilt }: Disc, coat: Coat): Group {
  const head = pet.joints[HEAD]!;
  const { up, side, ahead } = headFrame(pet);
  const lean = tilt + pet.mouth.at * 0.4;
  const slope = add(scaled(ahead, Math.cos(lean)), up, -Math.sin(lean));
  const strips = Array.from({ length: STRIPS }, (_, i) => {
    const across = ((i / (STRIPS - 1)) * 2 - 1) * (wide - thick);
    const reach = Math.sqrt(Math.max(0, (wide - thick) ** 2 - across ** 2));
    const middle = add(head, side, across);
    return shape(add(middle, slope, -reach), add(middle, slope, reach), thick, thick, { tone: coat.disc ?? 1, blend: 0.8, crease: 0.6 });
  });
  return { name: "head", at: placeOfHead(pet), shapes: strips };
}
