/** Legs as shapes to paint: soft ones with paws, a horse's with its hock and its hoof, and an elephant's columns. */
import type { Coat } from "../engine/animals";
import type { Body } from "../engine/bodies";
import { forwardOf, sideOf } from "../engine/frame";
import type { LimbKind } from "../engine/limbs";
import type { Pet } from "../engine/pet";
import { LEG, type LegPlace, MIDDLE } from "../engine/skeleton";
import { STRIDES } from "../engine/strides";
import { UP, type Vec, add, between, cross, dot, during, minus, scaled, unit } from "../engine/vectors";
import { type Camera, facingUs } from "./camera";
import { type Shape, shape } from "./shapes";

/** One leg to draw. */
interface LegToDraw {
  readonly joints: readonly [top: Vec, knee: Vec, ankle: Vec, paw: Vec];
  readonly place: LegPlace;
  readonly forward: Vec;
  /** Which way its toes point. */
  readonly toes: Vec;
  /** How far they turn in. */
  readonly inwards: Vec;
  readonly body: Body;
  readonly shade: number;
  /** The coat's ink above the knee, below it, and on the foot. */
  readonly arm: number;
  readonly leg: number;
  readonly foot: number;
}

/** Elbow and stifle go up into the fur of the body at every step, so a sock begins this far under them. */
const SOCK_FROM = 0.3;

/** Thick where it leaves the body and thinner all the way down: the leg grows out of the belly. */
function pawedLeg({ joints: [top, knee, ankle, paw], place: { front }, inwards, body: { thickLegs: thick, paw: wide }, shade, arm, leg, foot }: LegToDraw): Shape[] {
  const tip = add(add(paw, unit(minus(paw, ankle)), 0.7), inwards);
  const middle = (front ? 2.35 : 2.6) * thick;
  return [
    shape(top, knee, (front ? 3 : 3.7) * thick, middle, { shade, tone: arm, toneTo: arm, marksOf: "body" }),
    shape(knee, ankle, middle, wide, { blend: 1.2, tone: arm, toneTo: leg, turns: SOCK_FROM, shade, crease: 0.1 }),
    shape(ankle, tip, wide * 0.97, wide * 0.97, { blend: 1.3, tone: foot, toneTo: foot, shade, crease: 0.9 }),
  ];
}

/** Where the elbow and the stifle are on the way down to the wrist and the hock, and how far they stand out in front of it, in cm. */
const MUSCLE = { front: { part: 0.42, out: 0.1, top: 3.1, middle: 1.75 }, hind: { part: 0.48, out: 1.7, top: 4, middle: 2.3 } } as const;
/** How thick a leg is that has no muscle any more, only bone and tendon. */
const BONE = { wrist: 1.1, cannon: 0.76, fetlock: 0.98, pastern: 0.8 } as const;

/** How thick a leg is with wool on it. */
const CUFF = 3.2;

/** All its muscles are up at the body. From the wrist and the hock down it is thin, and it stands on the nail of one toe. */
function hoofedLeg({ joints: [top, knee, ankle, paw], place: { front }, forward, toes, body: { thickLegs: thick, paw: hoof, fleece }, shade, arm, leg, foot }: LegToDraw): Shape[] {
  const muscle = MUSCLE[front ? "front" : "hind"];
  const down = unit(minus(knee, top));
  const ahead = unit(add(forward, down, -dot(forward, down)));
  const bulge = add(between(top, knee, muscle.part), ahead, muscle.out);
  const sole = add(paw, UP, -(hoof - HOOF.high) * during(hoof, 0, 1));
  const { wrist, cannon, fetlock, pastern } = BONE;
  // Under its wool a sheep has thin dark legs.
  const cuff = fleece ? [shape(bulge, bulge, CUFF * thick, CUFF * thick, { blend: 0.3, tone: arm, toneTo: arm, shade, crease: 0.4 })] : [];
  return [
    shape(top, bulge, muscle.top * thick, muscle.middle * thick, { shade, tone: arm, toneTo: fleece ? arm : leg, turns: 0.85, marksOf: "body" }),
    shape(bulge, knee, muscle.middle * thick, wrist * thick, { blend: 1.4, tone: leg, toneTo: leg, shade }),
    shape(knee, ankle, wrist * thick, cannon * thick, { blend: 0.5, tone: leg, toneTo: leg, shade }),
    ...cuff,
    shape(ankle, paw, fetlock * thick, pastern * thick, { blend: 0.4, tone: leg, toneTo: leg, shade }),
    shape(add(sole, toes, HOOF.heel * hoof), add(sole, toes, HOOF.toe * hoof), HOOF.high, HOOF.high * 0.92, { blend: 0.15, tone: foot, toneTo: foot, shade, crease: 0.9 }),
  ];
}

/** Flat under the leg: from the heel to the toe, as parts of the size of the foot, and how thick, in cm. */
const HOOF = { heel: -0.35, toe: 0.5, high: 1 } as const;
const PAD = { heel: -0.35, toe: 0.42, high: 0.8 } as const;

/** As thick at the bottom as at the top, on a round flat foot. */
function pillar({ joints: [top, knee, ankle, paw], place: { front }, toes, body: { thickLegs: thick, paw: wide }, shade, arm, leg, foot }: LegToDraw): Shape[] {
  const column = 2.15 * thick;
  const high = wide * PAD.high;
  const sole = add(paw, UP, high - wide);
  return [
    shape(top, knee, (front ? 2.9 : 3.5) * thick, column, { shade, tone: arm, toneTo: leg, turns: 0.85, marksOf: "body" }),
    shape(knee, ankle, column, column * 0.94, { blend: 1, tone: leg, toneTo: leg, shade }),
    shape(add(sole, toes, PAD.heel * wide), add(sole, toes, PAD.toe * wide), high, high, { blend: 1, tone: foot, toneTo: foot, shade }),
  ];
}

/** How far its toes stand apart, in radians, how long they are, and how thick, as parts of the foot. */
const TOES = { apart: 0.75, long: 1.15, thick: 0.42, tip: 0.55 } as const;

/** Thin, out from under the body, and toes with round tips that hold on to anything. */
function sprawledLeg({ joints: [top, knee, ankle, paw], place: { side }, toes, body: { thickLegs: thick, paw: wide }, shade, arm, leg, foot }: LegToDraw): Shape[] {
  const sole = add(paw, UP, wide * (TOES.tip - 1));
  const out: Vec = [-toes[2] * side, 0, toes[0] * side];
  return [
    shape(top, knee, 2.6 * thick, 2 * thick, { shade, tone: arm, toneTo: arm, marksOf: "body" }),
    shape(knee, ankle, 2 * thick, 1.7 * thick, { blend: 0.8, tone: arm, toneTo: leg, shade, crease: 0.8 }),
    ...[-1, 0, 1].map((toe) => {
      const way = unit(add(scaled(toes, Math.cos(toe * TOES.apart + 0.5)), out, Math.sin(toe * TOES.apart + 0.5)));
      return shape(sole, add(sole, way, wide * TOES.long), wide * TOES.thick, wide * TOES.tip, { blend: 0.35, tone: foot, toneTo: foot, shade, crease: 0.8 });
    }),
  ];
}

const DRAWN: Readonly<Record<LimbKind, (leg: LegToDraw) => Shape[]>> = { paws: pawedLeg, hooves: hoofedLeg, pillars: pillar, sprawled: sprawledLeg, spider: sprawledLeg };

/** Standing, the foot is flat on the floor. Off it, it hangs from its leg, and its toes point down behind it. */
function toesOf(pet: Pet, body: Body, [, , ankle, paw]: LegToDraw["joints"]): Vec {
  const forward = forwardOf(pet);
  const hangs = during(paw[1] - pet.floor - body.paw, 0.2, 2);
  if (!hangs) return forward;
  const down = unit(minus(paw, ankle));
  const ahead = cross(sideOf(pet), down);
  return unit(between(forward, unit(add(ahead, down, dot(ahead, forward) > 0 ? 1 : -1)), hangs));
}

/** With its paw as high as this under the shoulder, as a part of the whole leg, a leg does something else than stand and walk. */
const RAISED = 0.45;

/**
 * Where a leg counts as being, to those it covers. A paw that is held up is in front of the face. One that walks is not:
 * its leg is beside the body, under the head and the mane, wherever the paw itself is put down.
 */
export function placeOfLeg(pet: Pet, { fullLeg }: Body, { first, side, front }: LegPlace): Vec {
  const [top, paw] = [pet.joints[first]!, pet.joints[first + 3]!];
  if (top[1] - paw[1] < RAISED * fullLeg[front ? "front" : "hind"]) return paw;
  return add(add(pet.joints[MIDDLE]!, sideOf(pet), side * 0.5), forwardOf(pet), front ? 0.3 : -0.3);
}

export function legShapes(pet: Pet, body: Body, coat: Coat, camera: Camera): Shape[][] {
  // The two legs on the far side are a little in the body's shade, so that four legs can be told apart.
  const sideways = facingUs(camera, sideOf(pet));
  const leg = coat.legs ?? 0;
  return LEG.map((place) => {
    const joints = pet.joints.slice(place.first, place.first + 4) as unknown as LegToDraw["joints"];
    return DRAWN[body.limbs]({
      joints, place, body, forward: forwardOf(pet), toes: toesOf(pet, body, joints), inwards: scaled(sideOf(pet), -place.side * STRIDES[body.stride].toesIn), shade: during(-place.side * sideways, 0.35, 0.8),
      arm: place.front ? (coat.arms ?? 0) : 0, leg, foot: coat.paws ?? leg,
    });
  });
}
