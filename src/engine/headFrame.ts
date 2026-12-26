import { bodyOf } from "./animals";
import type { Pet } from "./pet";
import { EAR_A, EAR_B, HEAD } from "./skeleton";
import { type Vec, add, between, cross, dot, minus, mix, unit } from "./vectors";

/** Which way the head points, read from its joints, so that a limp head looks limp. */
export function headFrame(pet: Pet): { up: Vec; side: Vec; ahead: Vec } {
  const { joints } = pet;
  const { base } = bodyOf(pet).ear;
  const up = unit(minus(between(joints[EAR_A]!, joints[EAR_B]!, 0.5), joints[HEAD]!));
  const across = minus(joints[EAR_B]!, joints[EAR_A]!);
  const side = unit(add(across, up, -dot(across, up)));
  // The ears do not grow right above the middle of the skull; tip the frame by as much.
  const ahead = unit(add(cross(up, side), up, -base[0] / base[1]));
  return { up: cross(side, ahead), side, ahead };
}

/** So high is something round at least when it lies on the floor. */
export const onFloor = (pet: Pet, [x, y, z]: Vec, thick: number): Vec => [x, Math.max(y, pet.floor + thick), z];

/** Where a trunk ends when it blows, `[ahead, up]`. */
const TRUNK_UP = [13.5, 4.5] as const;

/** The end of its nose: of the snout, or of the trunk, which goes up when its mouth opens. */
export function noseEnd(pet: Pet): { at: Vec; thick: number } {
  const { snout } = bodyOf(pet);
  const { up, ahead } = headFrame(pet);
  const spot = (out: number, high: number): Vec => add(add(pet.joints[HEAD]!, ahead, out), up, high);
  if (!snout.trunk) return { at: spot(...snout.to), thick: snout.narrow };
  const { to, narrow } = snout.trunk;
  const lifts = Math.max(0, pet.mouth.at);
  return { at: onFloor(pet, spot(mix(to[0], TRUNK_UP[0], lifts), mix(to[1], TRUNK_UP[1], lifts)), narrow), thick: narrow };
}
