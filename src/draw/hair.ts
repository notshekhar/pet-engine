/** Hair that stands off: a mane round a face or down a neck, and the fleece of a sheep. */
import { type Coat } from "../engine/animals";
import type { Body, Tufts } from "../engine/bodies";
import { forwardOf, neckWays } from "../engine/frame";
import { headFrame, onFloor } from "../engine/headFrame";
import type { Pet } from "../engine/pet";
import { CHEST, HEAD, HIP, MIDDLE } from "../engine/skeleton";
import { UP, type Vec, add, between, minus, scaled, unit } from "../engine/vectors";
import { type Group, type Shape, shape } from "./shapes";

/** So far behind the skull the hair round a face is, in cm. */
const MANE_BEHIND = 2;

/** All round a middle, in the plane of two directions, `far` along each of them. */
function tuftsRound(pet: Pet, middle: Vec, [one, other]: readonly [Vec, Vec], { count, long, wide, narrow }: Tufts, look: Partial<Shape>): Shape[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.5) / count) * Math.PI * 2;
    const way = add(scaled(one, Math.cos(angle)), other, Math.sin(angle));
    const [root, tip] = [add(middle, way, 0.8), add(add(middle, way), unit(way), long)];
    return shape(onFloor(pet, root, wide), onFloor(pet, tip, narrow), wide, narrow, look);
  });
}

/** Hair is a thing of its own: what is behind the face is behind it, and in front of it when it looks away. */
export function maneGroup(pet: Pet, { mane, skull }: Body, coat: Coat): Group[] {
  if (!mane) return [];
  const head = pet.joints[HEAD]!;
  const tone = coat.mane ?? 1;
  const { up, side, ahead } = headFrame(pet);
  if (mane.round) {
    const middle = add(add(head, ahead, -MANE_BEHIND), up, -0.6);
    const { round, tufts } = mane;
    const face = shape(onFloor(pet, add(middle, up, 1), round), onFloor(pet, add(add(middle, up, -1.8), ahead, -1), round), round, round, { tone, crease: 0.5 });
    const hair = tufts ? tuftsRound(pet, middle, [scaled(up, round), scaled(side, round)], tufts, { tone, blend: 0.3 }) : [];
    return [{ name: "mane", at: add(head, ahead, -1), shapes: [face, ...hair] }];
  }
  const thick = mane.crest ?? 0;
  const { back } = neckWays(pet);
  const top = add(add(head, up, skull * 0.82), ahead, -skull * 0.25);
  const nape = add(between(pet.joints[CHEST]!, head, 0.6), back, 3);
  const withers = add(pet.joints[CHEST]!, UP, 3.4);
  // It grows on the far side of the neck for as long as we see the face.
  const at = add(pet.joints[MIDDLE]!, forwardOf(pet), -20);
  return [{ name: "mane", at, shapes: [shape(top, nape, thick, thick * 1.1, { tone }), shape(nape, withers, thick * 1.1, thick * 0.6, { tone })] }];
}

/** Puffs of wool all round the body, seen from the side. */
export function fleeceShapes(pet: Pet, { fleece, girth, spine }: Body): Shape[] {
  if (!fleece) return [];
  const [hips, middle, chest] = [pet.joints[HIP]!, pet.joints[MIDDLE]!, pet.joints[CHEST]!];
  const along = unit(minus(chest, hips));
  return tuftsRound(pet, middle, [scaled(along, spine / 2 + 2.4 * girth), scaled(UP, 3.3 * girth)], fleece, { blend: 0.3 });
}
