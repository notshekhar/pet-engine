/**
 * The body as shapes to paint. Every bone is a cone with round ends. Seen from far away, the outline of such a cone is
 * exactly two circles and their tangents, so the outline of a whole pet can be worked out per pixel, and is right from every side.
 */
import { type Coat, bodyOf } from "../engine/animals";
import type { Body, Horns } from "../engine/bodies";
import { headFrame, noseEnd } from "../engine/headFrame";
import type { Pet } from "../engine/pet";
import { CHEST, EAR_A, EAR_B, HEAD, HIP, LEG, MIDDLE, NECK, STEP, TAIL, TAIL_BONES, TIP_A, TIP_B } from "../engine/skeleton";
import { type Vec, add, clamp } from "../engine/vectors";
import type { Camera } from "./camera";
import { fleeceShapes, maneGroup } from "./hair";
import { legShapes, placeOfLeg } from "./legs";
import { discGroup, shellGroup } from "./shell";

export interface Shape {
  readonly from: Vec;
  readonly to: Vec;
  readonly wide: number;
  readonly narrow: number;
  /** How softly it flows into the shape before it. */
  readonly blend: number;
  /** -1 is the coat's light ink, 1 its dark one. */
  readonly tone: number;
  /** The tone of its other end, if that is another one, and how far along it that begins. */
  readonly toneTo?: number;
  readonly turns?: number;
  /** How clearly its edge shows where it covers something else. */
  readonly crease: number;
  /** Only darkens. */
  readonly shade: number;
  /** The group whose marks go on over it, if that is not its own. */
  readonly marksOf?: string;
}

type Look = Partial<Omit<Shape, "from" | "to" | "wide" | "narrow">>;

/** Shapes that belong together. Groups cover each other by how near they are. */
export interface Group {
  readonly name: string;
  readonly at: Vec;
  readonly shapes: readonly Shape[];
}

export const shape = (from: Vec, to: Vec, wide: number, narrow: number, look: Look = {}): Shape => ({ from, to, wide, narrow, blend: 1, tone: 0, crease: 0, shade: 0, ...look });

export function shapesOf(pet: Pet, coat: Coat, camera: Camera): Group[] {
  const { joints } = pet;
  const body = bodyOf(pet);
  return [
    { name: "tail", at: joints[TAIL + 5]!, shapes: tailShapes(pet, body, coat) },
    { name: "body", at: joints[MIDDLE]!, shapes: bodyShapes(pet, body) },
    ...(body.shell ? [shellGroup(pet, body.shell, coat, camera)] : []),
    ...(body.disc ? [discGroup(pet, body.disc, coat)] : headGroups(pet, body, coat)),
    ...maneGroup(pet, body, coat),
    ...legShapes(pet, body, coat, camera).map((shapes, i) => ({ name: `leg${i}`, at: placeOfLeg(pet, body, LEG[i]!), shapes })),
  ];
}

function tailShapes({ joints, fluff }: Pet, { tail }: Body, coat: Coat): Shape[] {
  // Half as thick again when it has had a fright, if there is enough fur on it.
  const thick = 1 + (fluff.at - 1) * tail.fluffs;
  return Array.from({ length: TAIL_BONES - 1 }, (_, i) =>
    shape(joints[TAIL + i]!, joints[TAIL + i + 1]!, tail.sizes[i]! * thick, tail.sizes[i + 1]! * thick, { blend: 0.04, tone: coat.tail?.(i) ?? 0, toneTo: coat.tail?.(i + 1) ?? 0, crease: tail.curls ? 0.9 : 0 }));
}

/** A soft body: rounder when it is pressed down on its legs, longer and thinner when it flies. */
const plumpOf = (pet: Pet, part: Pet["hip"], rest: number): number =>
  1 + clamp((rest + pet.floor - part.y) * 0.035, -0.08, 0.16) * (pet.inAir ? 0.5 : 1) - Math.min(0.08, Math.abs(part.vy) / 3500);

/** A neck longer than this is not hidden behind the head. */
const NECK_SHOWS = 1.15;

function bodyShapes(pet: Pet, body: Body): Shape[] {
  const { girth, ruff, neck, disc, cranes } = body;
  const { joints, pose } = pet;
  const breath = Math.sin(pet.step * STEP * 2.4) * 0.14;
  const hips = 4.3 * girth * plumpOf(pet, pet.hip, pose.hip.at);
  const belly = 4.3 * girth + breath;
  const chest = 4.2 * girth * plumpOf(pet, pet.chest, pose.chest.at);
  return [
    shape(joints[HIP]!, joints[MIDDLE]!, hips, belly),
    shape(joints[MIDDLE]!, joints[CHEST]!, belly, chest, { blend: 1.4 }),
    shape(joints[CHEST]!, joints[NECK]!, chest, 3.7 * ruff, { blend: 1.4 }),
    ...(neck > NECK_SHOWS || disc || cranes ? [shape(joints[NECK]!, joints[HEAD]!, 3.7 * ruff, 3 * ruff, { blend: 1 })] : []),
    ...fleeceShapes(pet, body),
  ];
}

/** The head, and what sticks out of it towards you, which covers it. */
function headGroups(pet: Pet, { skull, snout, ear, cheeks, horns, tusks }: Body, coat: Coat): Group[] {
  const { joints } = pet;
  const head = joints[HEAD]!;
  const { up, side, ahead } = headFrame(pet);
  const cheek = (way: number): Vec => add(add(head, side, way * 1.3 * cheeks), up, -0.3 * cheeks);
  const spot = ([out, high]: readonly [number, number]): Vec => add(add(head, ahead, out), up, high);
  const { ears = 0 } = coat;
  const [left, right] = typeof ears === "number" ? [ears, ears] : ears;
  const earShape = (root: number, tip: number, tone: number): Shape => shape(joints[root]!, joints[tip]!, ear.wide, ear.narrow, { blend: ear.blend, tone, crease: 1 });
  const bothEars = [earShape(EAR_A, TIP_A, left), earShape(EAR_B, TIP_B, right)];
  const pair = ({ base, tip, wide, narrow }: Horns, look: Look): Shape[] => [-1, 1].map((way) => {
    const root = add(add(add(head, ahead, base[0]), up, base[1]), side, way * base[2]);
    return shape(root, add(add(add(root, ahead, tip[0]), up, tip[1]), side, way * tip[2]), wide, narrow, { blend: 0.2, crease: 0.8, ...look });
  });
  const nose = shape(spot(snout.from), spot(snout.to), snout.wide, snout.narrow, { blend: 2, tone: coat.snout ?? 0, crease: 1 });
  const trunk = snout.trunk ? [{ ...nose, marksOf: "head" }, shape(spot(snout.to), noseEnd(pet).at, snout.narrow, snout.trunk.narrow, { blend: 0.8, tone: coat.snout ?? 0, crease: 1, marksOf: "head" })] : [];
  const inFront = (name: string, far: number, shapes: readonly Shape[]): Group[] => (shapes.length ? [{ name, at: add(head, ahead, far), shapes }] : []);
  return [
    ...inFront("head", 2, [
      shape(cheek(-1), cheek(1), skull, skull, { crease: 1 }),
      ...(snout.trunk ? [] : [nose]),
      ...(horns ? pair(horns, { tone: coat.horns ?? -1 }) : []),
      ...(ear.folds ? [] : bothEars),
    ]),
    ...(ear.folds ? bothEars.flatMap((shape, i) => inFront(`ear${i}`, 3, [shape])) : []),
    ...inFront("tusks", 4, tusks ? pair(tusks, { tone: -1 }) : []),
    ...inFront("trunk", 5, trunk),
  ];
}
