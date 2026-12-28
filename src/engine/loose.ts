/**
 * Loose: in your hand, thrown, or knocked over.
 *
 * Nothing is posed here. Every joint is a weight that flies by itself. What keeps them a pet: in each step its resting
 * shape is laid over the joints as well as it fits, turned and moved but never bent, and every joint is pulled towards
 * its place in it. That cannot stretch or fold up, and the pet keeps its speed and its spin.
 */
import { bodyOf } from "./animals";
import { type Chain, type LooseName, earJoints, limb, looseLeg, pairOf, standsUp } from "./bodies";
import { dangle, droops, gripOf, hangLighter, turnedShape } from "./hanging";
import { headFrame } from "./headFrame";
import { flyJoints, posedJoints } from "./joints";
import { type LoosePet, shove, speedOf, spinTo } from "./momentum";
import { type Hit, SAGS_OFF, harder, reachOf, stopAtWalls, strengthOf, stun } from "./crash";
import { type Pet, chase, still } from "./pet";
import { sail } from "./gliding";
import { TURNS_WITHIN, canStand, kickOff, rightItself, timeToLand } from "./righting";
import { legsIn, neckNow, wantsIn } from "./shelter";
import { CHEST, EAR_A, HEAD, HIP, JOINTS, LEG, LEGS, NECK, STEP, TAIL, TIP_B, WEIGHT, middleOfWeight } from "./skeleton";
import { bottomAt } from "./screens";
import { type Surface, type World, besideBoxes, surfaceAt, surfaceUnder } from "./surfaces";
import { isStiff } from "./limbs";
import { flexTail } from "./tail";
import { type Axes, axesOf, eachAxis, turnAxes, turnBetween, turnTowards } from "./turning";
import { UP, type Vec, add, clamp, cross, dot, hypot, minus, mix, nearestTurn, scaled, size, unit } from "./vectors";
import { leaveFloor } from "./walking";

export const isLoose = (pet: Pet): pet is LoosePet => pet.loose !== null;

/** The body is firm, the legs dangle, the tail only follows. */
const FIRM: readonly number[] = Array.from({ length: JOINTS }, (_, i) => (i <= TAIL ? 0.3 : i < LEGS ? 0.004 : [0.3, 0.09, 0.06, 0.05][(i - LEGS) % 4]!));

/** Kicks a second, and how far each bone of a leg swings. */
const KICKS = 1.25;

const KICK_SWINGS = [0.5, 0.65, 0.45];

/** One leg after the other, as if it still ran. */
const KICK_STARTS = [0, 0.5, 0.65, 0.15];

/** Most when it has just been lifted or is swung about. Then it gives in and hangs, with a lazy kick now and then. */
function wantsToKick(pet: LoosePet, lands: number): number {
  const { t, shape } = pet.loose;
  if (pet.limp || pet.loose.stun.left) return 0;
  if (!pet.hold) return lands > TURNS_WITHIN ? 0.7 : 0;
  // What dangles has given in, but for a lazy kick.
  if (shape === "dangle") return Math.sin((t - 1.2) * 1.1) > 0.9 ? 0.3 : 0;
  const isSwung = hypot(pet.hold.vx, pet.hold.vy) > 130;
  return t < 1.2 || isSwung ? 0.8 : Math.sin((t - 1.2) * 1.1) > 0.7 ? 0.5 : 0;
}

/** It goes where the wind goes, and cannot do anything about it. */
const isBlown = ({ loose, step }: LoosePet): boolean => loose.blownAt === step;

/** The resting shape of this moment: with legs that kick, and hips that swing the other way. */
function restNow(pet: LoosePet): readonly Vec[] {
  const body = bodyOf(pet);
  const { shape, kick, tuck, t } = pet.loose;
  const rest = body.shapes[shape];
  if (tuck.at > 0.01) return legsIn(rest, body, shape, tuck.at);
  if (kick.at < 0.02) return rest;
  const joints = [...rest];
  LEG.forEach(({ front, side, first }, i) => {
    const beat = (t * KICKS + KICK_STARTS[i]!) * Math.PI * 2;
    const angles = looseLeg(shape, front, body.limbs).map((angle, k) => angle + Math.sin(beat - k * 0.9) * KICK_SWINGS[k]! * kick.at);
    const splay = (1 + Math.cos(beat)) * 0.35 * side * kick.at;
    limb(rest[first]!, body.bones[pairOf(front)], angles).forEach((joint, k) => { joints[first + k] = add(joint, [0, 0, splay * k]); });
  });
  return joints;
}

/** How a shape lies over its back as it is now: in the hanging one the spine points up, in the falling one ahead. */
function alongSpine({ joints }: Pet, shape: LooseName): Axes {
  const across = minus(joints[LEG[3]!.first]!, joints[LEG[2]!.first]!);
  const along = unit(minus(joints[CHEST]!, joints[HIP]!));
  const side = unit(add(across, along, -dot(across, along)));
  return shape === "hang" ? [cross(along, side), along, side] : [along, cross(side, along), side];
}

export function goLoose(pet: Pet, shape: LooseName): void {
  pet.loose = { shape, turned: alongSpine(pet, shape), spin: [0, 0, 0], touched: 0, t: 0, kick: still(0), tuck: still(0), slack: still(0), head: headAxes(pet), stun: { left: 0, off: [0, 0, 0] }, blownAt: -1 };
  Object.assign(pet, { ease: null, curl: still(0), flop: still(0), roll: { at: 0, v: 0, wheel: 0, quiet: 1, isOpening: false } });
  leaveFloor(pet);
}

/** A cat hangs by its neck like a kitten. On hooves, or too stout to ever stand up, it hangs with its hips behind it: upright it would seem to walk on two. */
const isLifted = (pet: Pet): boolean => isStiff(bodyOf(pet).limbs) || !standsUp(bodyOf(pet));
export const hangLoose = (pet: Pet): void => goLoose(pet, isLifted(pet) ? "dangle" : "hang");

/** What it hung by has let go: the falling shape lies along the spine, however that hung. */
export function letFall(pet: Pet): void {
  const { loose } = pet;
  if (!loose || loose.shape === "fall") return;
  const [ahead] = loose.turned;
  loose.shape = "fall";
  loose.turned = alongSpine(pet, "fall");
  layOver(pet as LoosePet);
  pet.yawGoal = ahead[0] < 0 ? Math.PI - 0.3 : 0.3;
}

/** Its weight pulls its hips down, and what it hangs by its neck up. */
export function hangFrom(pet: Pet): void {
  if (!pet.loose) return;
  if (pet.loose.shape === "fall") hangLoose(pet);
  pet.loose.blownAt = pet.step;
  if (isLifted(pet)) return holdLevel(pet as LoosePet);
  const pull = HANGS_BY * pet.size * STEP * STEP;
  pet.before[NECK] = add(pet.before[NECK]!, UP, -pull);
  pet.before[HIP] = add(pet.before[HIP]!, UP, (pull * WEIGHT[NECK]!) / WEIGHT[HIP]!);
}
/** For a cat, in cm a second squared. */
const HANGS_BY = 2600;

/** Finds how the shape has to be turned to lie over the joints best, starting from how it lay a step ago. */
function fitShape(pet: LoosePet, shape: readonly Vec[], weights: readonly number[]): Vec[] {
  const { loose, joints } = pet;
  const middle = middleOfWeight(joints, weights);
  const shapeMiddle = middleOfWeight(shape, weights);
  let spread: Axes = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  joints.forEach((joint, i) => {
    const off = minus(joint, middle);
    const place = minus(shape[i]!, shapeMiddle);
    spread = eachAxis(spread, (sum, axis) => add(sum, off, weights[i]! * place[axis]));
  });
  const was = loose.turned;
  for (let pass = 0; pass < 4; pass++) {
    const by = loose.turned.reduce<Vec>((sum, axis, k) => add(sum, cross(axis, spread[k]!)), [0, 0, 0]);
    const fits = Math.abs(loose.turned.reduce((sum, axis, k) => sum + dot(axis, spread[k]!), 0)) + 1e-6;
    loose.turned = turnAxes(loose.turned, scaled(by, 1 / fits));
  }
  loose.spin = was.reduce<Vec>((sum, axis, k) => add(sum, cross(axis, loose.turned[k]!), 0.5 / STEP), [0, 0, 0]);
  return shape.map((place) => loose.turned.reduce<Vec>((sum, axis, k) => add(sum, axis, place[k]! - shapeMiddle[k]!), middle));
}

/** Lays a new shape over the joints before anybody asks how fast it spins: what it is turned by for that is no spin. */
function layOver(pet: LoosePet): void {
  for (let pass = 0; pass < 8; pass++) fitShape(pet, restNow(pet), WEIGHT);
  pet.loose.spin = [0, 0, 0];
}

/** How much of the way from the body's turn to the right way up the head goes, and how fast it gets there, in radians a second. */
const LEVELS = 0.7;
const HEAD_TURNS = 24;

function headAxes(pet: Pet): Axes {
  const { ahead, up, side } = headFrame(pet);
  return [ahead, up, side];
}

/**
 * However the body hangs or tumbles, the head tries to stay the right way up. Real cats turn the head round first too. Without
 * muscles it goes with the body. It always turns on from where it is, or it would snap round after a hit and take its ears along.
 */
function levelHead(pet: LoosePet, goals: Vec[]): Vec[] {
  const { loose } = pet;
  const isSlack = pet.limp > 0 || loose.stun.left > 0;
  const level = axesOf(mix(pet.yawGoal, Math.PI / 2, 0.35), 0);
  const wanted = isSlack ? loose.turned : turnAxes(loose.turned, scaled(turnBetween(loose.turned, level), LEVELS));
  loose.head = turnTowards(loose.head, wanted, HEAD_TURNS * STEP);
  const [ahead, up, side] = loose.head;
  const { ear } = bodyOf(pet);
  const neck = neckNow(pet);
  if (!isSlack) goals[HEAD] = add(add(goals[NECK]!, ahead, mix(3, 5, droops(pet)) * neck), up, mix(4, 0, droops(pet)) * neck);
  goals.splice(EAR_A, 4, ...earJoints(ear, goals[HEAD]!, ahead, side));
  return goals;
}

/** In your hand only the neck is held, and the rest hangs from it. It keeps its face to you while it swings, and wriggles to get free. */
function hangInHand(pet: LoosePet): Vec[] {
  const { loose } = pet;
  const shape = restNow(pet);
  fitShape(pet, shape, WEIGHT);
  const wriggle = Math.sin(loose.t * KICKS * Math.PI) * 0.3 * loose.kick.at;
  const goals = levelHead(pet, turnedShape(shape, axesOf(pet.yawGoal + wriggle, 0)));
  dangle(pet, goals);
  return goals;
}

function pullToShape(pet: LoosePet): Vec[] {
  const goals = levelHead(pet, fitShape(pet, restNow(pet), WEIGHT));
  // A kicking leg is not a dangling one: its muscles pull.
  const firm = (i: number): number => (i >= LEGS && (i - LEGS) % 4 ? mix(FIRM[i]!, 0.2, clamp(pet.loose.kick.at, 0, 1)) : FIRM[i]!);
  const strength = strengthOf(pet.loose) * gripOf(pet);
  // However limp it is, a skull does not bend: its ears stay where they are on it.
  const onHead = minus(pet.joints[HEAD]!, goals[HEAD]!);
  const pulls = goals.map((goal, i) => (strength < 1 && i >= EAR_A && i <= TIP_B ? minus(add(goal, onHead), pet.joints[i]!) : scaled(minus(goal, pet.joints[i]!), firm(i) * strength)));
  // Muscles cannot push the pet through the air: together their pulls have to come to nothing.
  const push = middleOfWeight(pulls);
  pet.joints = pet.joints.map((joint, i) => minus(add(joint, pulls[i]!), push));
  for (let pass = 0; pass < 4; pass++) bodyOf(pet).chains.forEach((bone) => tie(pet.joints, bone));
  return goals;
}

function tie(joints: Vec[], [a, b, length]: Chain): void {
  const line = minus(joints[b]!, joints[a]!);
  const off = (size(line) - length) / (size(line) || 1);
  const share = WEIGHT[b]! / (WEIGHT[a]! + WEIGHT[b]!);
  joints[a] = add(joints[a]!, line, off * share);
  joints[b] = add(joints[b]!, line, -off * (1 - share));
}

function follow(joints: Vec[], parent: number, child: number, length: number): void {
  joints[child] = add(joints[parent]!, unit(minus(joints[child]!, joints[parent]!)), length);
}

/** Whatever its shape springs back with, and its turn round pushes off with, the soft body takes up: once it has hit a wall it falls beside it. */
function sagOffWall(pet: LoosePet): void {
  const { off } = pet.loose.stun;
  // Off the ceiling it just falls. Without a wall `off` is nothing, and so is this.
  if (!off[1]) shove(pet, scaled(off, Math.min(0, SAGS_OFF - dot(speedOf(pet), off))));
}

/** Moves all of it back in, as it is and as fast as it is. */
function stayInside(pet: LoosePet, { left, right }: World): void {
  const { thick } = bodyOf(pet);
  const [past, before] = [Math.max(0, ...pet.joints.map(([x], i) => x + reachOf(thick, i) - right)), Math.max(0, ...pet.joints.map(([x], i) => left + reachOf(thick, i) - x))];
  const by: Vec = [before - past, 0, 0];
  if (!by[0]) return;
  pet.joints = pet.joints.map((joint) => add(joint, by));
  pet.before = pet.before.map((joint) => add(joint, by));
}

/** What is already deep in the floor when that comes up under it is pushed out no faster than this, in cm a step. */
const PUSH_OUT = 0.8;

/** The floor and the walls stop the joints, and take speed away. `lands`: the seconds until it lands. */
function touchRoom(pet: LoosePet, world: World, lands: number): void {
  let isTouching = false;
  let hardest: Hit | null = null;
  const { thick } = bodyOf(pet);
  pet.joints.forEach((joint, i) => {
    const speed = minus(joint, pet.before[i]!);
    const low = pet.floor + thick[i]! - joint[1];
    if (low > 0) {
      isTouching = true;
      joint[1] += Math.min(low, Math.max(PUSH_OUT, -speed[1]));
      speed[1] = speed[1] < -0.3 ? -speed[1] * 0.25 : Math.max(0, speed[1]);
      speed[0] *= 0.965;
      speed[2] *= 0.965;
    }
    hardest = harder(hardest, stopAtWalls(joint, speed, world, reachOf(thick, i)));
    pet.before[i] = minus(joint, speed);
  });
  pet.loose.touched = isTouching ? pet.loose.touched + STEP : 0;
  if (pet.hold) return;
  if (hardest) stun(pet.loose, hardest, lands - TURNS_WITHIN);
  sagOffWall(pet);
}

/** The bones of a leg are laid out from the body down, and can end in the floor. Then the leg folds: its paw stays on top. */
function keepLegsUp(pet: LoosePet): void {
  const { thick } = bodyOf(pet);
  for (let i = LEGS; i < JOINTS; i++) {
    const up = pet.floor + thick[i]! - pet.joints[i]![1];
    if (up <= 0) continue;
    pet.joints[i]![1] += up;
    pet.before[i] = add(pet.before[i]!, UP, up);
  }
}

/** Turns it upright under what carries it. */
const holdLevel = (pet: LoosePet): void => spinTo(pet, scaled(turnBetween(pet.loose.turned, axesOf(pet.yawGoal, 0)), 6), 9 * STEP);

/** Your hand can throw it into a box, and the wind cannot. */
const landsOn = ({ loose }: Pet, { surfaces }: World): readonly Surface[] => (loose && loose.blownAt >= 0 ? besideBoxes(surfaces) : surfaces);

/** Nothing holds it any more: it falls onto what is under it, with the speed it has. */
export function fall(pet: Pet, world: World): void {
  const [, height] = middleOfWeight(pet.joints);
  pet.floor = surfaceUnder(landsOn(pet, world), pet.x, height)?.y ?? bottomAt(world, pet.x, height);
  kickOff(pet);
  pet.plan = [{ do: "land", t: 0 }];
}

/** What a step leaves of the speed of something that dangles from a hand. The air holds it back, so it trails behind for as long as it is carried. */
const HANDS_AIR = 0.992;

export function moveLoose(pet: LoosePet, world: World): void {
  const { loose, hold } = pet;
  loose.t += STEP;
  loose.stun.left = Math.max(0, loose.stun.left - STEP);
  const lands = hold ? Infinity : timeToLand(pet, world);
  chase(loose.kick, wantsToKick(pet, lands), 5);
  chase(loose.tuck, wantsIn(pet, lands), 11);
  chase(loose.slack, hold ? 1 : 0, hold ? 8 : 22);
  flyJoints(pet, hold ? HANDS_AIR : 0.9995);
  if (!hold) sail(pet);
  if (hold) {
    pet.joints[NECK] = [hold.x, hold.y, pet.z];
    hangLighter(pet);
  }
  // On a line, whatever swings out of it comes back.
  else if (!world.depth) shove(pet, [0, 0, ((pet.lane - middleOfWeight(pet.joints)[2]) * 60 - speedOf(pet)[2] * 12) * STEP]);
  const goals = hold ? hangInHand(pet) : pullToShape(pet);
  touchRoom(pet, world, lands);
  // However hard it is pulled about, no bone is ever seen to stretch.
  for (const [a, b, length] of bodyOf(pet).chains) follow(pet.joints, a, b, length);
  if (!hold) keepLegsUp(pet);
  // Its own bones may have pushed its head through a wall.
  if (!hold) stayInside(pet, world);
  flexTail(pet, goals, () => (hold ? 0.02 : 0.035));
  if (!hold && !pet.limp && !loose.stun.left && !isBlown(pet)) rightItself(pet, lands);
  followJoints(pet, world);
  if (hold || pet.limp || loose.stun.left || isBlown(pet)) return;
  if (canStand(pet)) standUp(pet);
}

/** While it is loose the body goes where the joints go. */
function followJoints(pet: Pet, world: World): void {
  const [hips, chest] = [pet.joints[HIP]!, pet.joints[CHEST]!];
  pet.x = (hips[0]! + chest[0]!) / 2;
  if (!pet.hold) pet.z = (hips[2]! + chest[2]!) / 2;
  Object.assign(pet.hip, { y: hips[1]!, vy: 0 });
  Object.assign(pet.chest, { y: chest[1]!, vy: 0 });
  pet.vx = pet.vz = 0;
  LEG.forEach(({ first }, i) => { pet.legs[i]!.at = add(pet.joints[first + 3]!, UP, -bodyOf(pet).paw); });
  // In your hand it passes in front of everything there is to stand on.
  if (pet.hold) return void (pet.floor = bottomAt(world, pet.hold.to.x, pet.hold.to.y));
  const here = surfaceAt(world.surfaces, pet.x, pet.floor, 0);
  // It lands on something higher only when it comes down on it with all of its body, not when half of it already hangs below.
  const lowest = Math.min(...pet.joints.filter((_, i) => i <= CHEST || i >= LEGS).map((joint) => joint[1]));
  const under = surfaceUnder(landsOn(pet, world), pet.x, lowest + 5);
  if (under && (!here || (under.y > pet.floor && speedOf(pet)[1] < 0))) pet.floor = under.y;
}

/** What is left between how it landed and how it wants to stand fades out: this fast, in cm a second, but not sooner or later than that. */
const EASES = { speed: 55, least: 0.24, most: 0.45 } as const;

/** Its legs take the weight, and the speed it came with is run off. */
function standUp(pet: LoosePet): void {
  const [ahead] = pet.loose.turned;
  const joints = pet.joints;
  const [vx, , vz] = speedOf(pet);
  const fallOf = (joint: number): number => clamp((joints[joint]![1] - pet.before[joint]![1]) / STEP, -420, 100);
  Object.assign(pet, { vx, vz, turn: 0, loose: null, yaw: nearestTurn(pet.yawGoal, Math.atan2(ahead[2], ahead[0])) });
  pet.hip.vy = fallOf(HIP);
  pet.chest.vy = fallOf(CHEST);
  pet.head.height = { at: pet.chest.y, v: pet.chest.vy };
  pet.legs.forEach((leg) => {
    leg.mode = leg.at[1] < pet.floor + 0.6 ? "down" : "air";
    if (leg.mode === "down") leg.at[1] = pet.floor;
  });
  const wanted = posedJoints(pet);
  const off = joints.map((joint, i) => minus(joint, wanted[i]!));
  pet.ease = { t: 0, lasts: clamp(Math.max(...off.map(size)) / EASES.speed, EASES.least, EASES.most), off };
}
