/** Where the parts of the body are from its two weights, hips and chest. */
import { bodyOf } from "./animals";
import { pairOf } from "./bodies";
import { LIMBS } from "./limbs";
import type { Pet } from "./pet";
import { CHEST, HEAD, HIP, LEG } from "./skeleton";
import { STRIDES } from "./strides";
import { type Vec, add, clamp, cross, during, hypot, minus, mix, unit } from "./vectors";

export const forwardOf = (pet: Pet): Vec => [Math.cos(pet.yaw), 0, Math.sin(pet.yaw)];

export const sideOf = (pet: Pet): Vec => [-Math.sin(pet.yaw), 0, Math.cos(pet.yaw)];

/** Hips and chest are always one spine apart, so a steep back is also a shorter one. */
export function girdleAt(pet: Pet, front: boolean): Vec {
  const { spine } = bodyOf(pet);
  const rise = clamp(pet.chest.y - pet.hip.y, -spine * 0.95, spine * 0.95);
  const half = Math.sqrt(spine ** 2 - rise ** 2) / 2;
  const at = add([pet.x, 0, pet.z], forwardOf(pet), pet.pose.shift.at + (front ? half : -half));
  at[1] = front ? pet.chest.y : pet.hip.y;
  return at;
}

/** The body leans over the feet that carry it, so a walking pet waddles. The feet themselves aim from the unswayed body. */
export const bodyAt = (pet: Pet, front: boolean): Vec => add(girdleAt(pet, front), sideOf(pet), (front ? pet.sway.front : pet.sway.hind).at);

/** Along its back, up from it, and to its right. Tumbling through the air its sides are where it has turned them. */
export function bodyWays(pet: Pet): { ahead: Vec; up: Vec; side: Vec } {
  const ahead = unit(minus(pet.joints[CHEST]!, pet.joints[HIP]!));
  const side = pet.loose ? pet.loose.turned[2] : sideOf(pet);
  return { ahead, up: cross(side, ahead), side };
}

/** Along the neck from the chest to the head, and to the back of it, where a mane grows. */
export function neckWays({ joints, yaw }: Pet): { along: Vec; back: Vec } {
  const along = unit(minus(joints[HEAD]!, joints[CHEST]!));
  return { along, back: unit(cross([-Math.sin(yaw), 0, Math.cos(yaw)], along)) };
}

/** How far apart left and right are: many put their feet more in one line the faster they go. */
const trackOf = (pet: Pet): number => mix(1, STRIDES[bodyOf(pet).stride].track, during(hypot(pet.vx, pet.vz), 8, 26));

/** Where a foot belongs when nothing moves. */
export function homeOf(pet: Pet, index: number): Vec {
  const { front, side } = LEG[index]!;
  const { girth, limbs } = bodyOf(pet);
  const reach = (front ? pet.pose.front : pet.pose.hind).at;
  const at = add(add(girdleAt(pet, front), forwardOf(pet), reach), sideOf(pet), side * 2.5 * girth * LIMBS[limbs][pairOf(front)].spreads * trackOf(pet));
  at[1] = pet.floor;
  return at;
}

export const farFromHome = (pet: Pet, index: number): number => {
  const home = homeOf(pet, index);
  return hypot(pet.legs[index]!.at[0] - home[0], pet.legs[index]!.at[2] - home[2]);
};
