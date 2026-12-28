import { newHangingTail } from "./hangingTail";
import { type PetKind, bodyOf, sizeOf } from "./animals";
import { homeOf } from "./frame";
import { type Pose, gaitAt } from "./gaits";
import { posedJoints } from "./joints";
import { measureIn } from "./ownUnits";
import { type Pet, type Spring, still } from "./pet";
import { LEG } from "./skeleton";
import { toyOf } from "./toys";
import type { Vec } from "./vectors";
import { newWool } from "./wool";

export interface Beginning {
  readonly kind: PetKind;
  readonly x: number;
  readonly z?: number;
  readonly floor: number;
  readonly seed: number;
  readonly yaw?: number;
  readonly wool: { readonly x: number; readonly z?: number };
}

/** Until somebody tells it what time it is. */
const NOON = 12;

/** A pet that stands where it is told to, with what it plays with beside it. */
export function newPet({ kind, x, z = 0, floor, seed, yaw = 0.5, wool }: Beginning): Pet {
  const size = sizeOf(kind);
  const pet = standing({ kind, x: x / size, z: z / size, floor: floor / size, seed, yaw, wool: { x: wool.x / size, z: (wool.z ?? 0) / size } });
  measureIn(pet, size);
  return pet;
}

/** All of it in its own units. */
function standing({ kind, x, z, floor, seed, yaw, wool }: Required<Beginning>): Pet {
  const body = bodyOf({ kind, unit: 1 });
  const { stand } = body.poses;
  const pet: Pet = {
    step: 0, kind, size: sizeOf(kind), unit: 1, seed, lane: z, x, vx: 0, z, vz: 0, floor, yaw, yawGoal: yaw, turn: 0,
    hip: { y: floor + stand.hip, vy: 0 }, chest: { y: floor + stand.chest, vy: 0 },
    pose: Object.fromEntries(Object.entries(stand).map(([name, at]) => [name, still(at)])) as Record<keyof Pose, Spring>,
    stride: 0, starts: [...gaitAt(0, body).starts],
    legs: LEG.map(() => ({ at: [0, floor, 0], from: [0, floor, 0], mode: "down" })),
    head: { yaw: still(0), pitch: still(0), tilt: still(0), height: still(floor + stand.chest) },
    sway: { front: still(0), hind: still(0) }, tailSide: still(1), hangingTail: body.tail.hangs && newHangingTail(), wag: still(0), fluff: still(1), ears: still(0), flick: { ear: 0, at: 1.5 },
    eyes: still(1), pupil: still(0.75), gaze: { x: still(0), y: still(0) }, mouth: still(0), wings: still(0), blinkAt: 2, purr: 0, isHappy: false,
    inAir: false, settling: 0, joints: [], before: [], loose: null, ease: null, hold: null,
    curl: still(0), flop: still(0), roll: { at: 0, v: 0, wheel: 0, quiet: 1, isOpening: false }, spell: null, limp: 0, taps: [], carry: null,
    point: { x, z, wasX: x, still: 0, way: 0, far: 0, hasMoved: false, turns: [] },
    wool: newWool(toyOf({ kind }), wool.x, floor, wool.z ?? 0), hasWool: false,
    plan: [], tired: 0, recent: [], lastDid: {}, whim: null, hour: NOON, storyAt: null, told: [], turnedBack: 0, mood: "free", news: null, hasCalled: false, puffs: [], said: null, butterfly: null, bubbles: [], box: null, prop: null, mate: null, isPerched: false, others: [], goal: null, music: null, voice: null,
  };
  pet.legs.forEach((leg, i) => { leg.at = homeOf(pet, i); });
  pet.joints = posedJoints(pet);
  pet.before = pet.joints.map((joint): Vec => [...joint]);
  return pet;
}
