/** The righting reflex: a falling pet sees where it is going to land, and has its front paws under it by then. */
import { bodyOf } from "./animals";
import { fallTime } from "./flight";
import { sinksOf } from "./gliding";
import { type LoosePet, shove, speedOf, spinTo } from "./momentum";
import type { Pet } from "./pet";
import { GRAVITY, LEG, STEP, middleOfWeight } from "./skeleton";
import type { World } from "./surfaces";
import { axesOf, turnBetween } from "./turning";
import { type Vec, dot, scaled, size, unit } from "./vectors";

/** Nose down by this much when it lands, so that the front paws are always the first to touch. */
const LANDS_DIPPED = 0.55;
/** A falling pet needs this long, in seconds, to turn round. Before that it just flies and tumbles. */
export const TURNS_WITHIN = 0.42;

/** How fast it turns at most, in radians a second: in the air, and over the floor, where it has to roll itself over. */
const FASTEST_TURN = 34;
const ROLLS_OVER = 14;

/** Seconds until its middle is as low over something `floor` high as it is when it lands there. */
function timeTo(floor: number, [, height]: Vec, up: number, landsAt: number, sinks = Infinity): number {
  // Thrown down hard, wings only brake it: it counts as falling freely until they have.
  const sails = up < -sinks ? Infinity : sinks;
  return up / GRAVITY + fallTime(Math.max(0, height - floor - landsAt) + up ** 2 / (2 * GRAVITY), sails);
}

/** Seconds until it lands on what is under it, or on something higher that its way through the air leads to. */
export function timeToLand(pet: Pet, { surfaces }: World): number {
  const { landsAt } = bodyOf(pet);
  const middle = middleOfWeight(pet.joints);
  const [along, up] = speedOf(pet);
  const sinks = sinksOf(pet);
  return surfaces
    .filter(({ y }) => y > pet.floor && middle[1] > y + landsAt)
    .map(({ y, from, to }) => ({ from, to, t: timeTo(y, middle, up, landsAt, sinks) }))
    .filter(({ from, to, t }) => middle[0] + along * t >= from && middle[0] + along * t <= to)
    .reduce((soonest, { t }) => Math.min(soonest, t), timeTo(pet.floor, middle, up, landsAt, sinks));
}

/** The turn that is still missing until it lies in the air the way it wants to land, looking along `yaw`. */
const turnLeft = ({ loose }: LoosePet, yaw: number): Vec => turnBetween(loose.turned, axesOf(yaw, LANDS_DIPPED));

/** From here on, in radians, the other way round is about as short. */
const HALF_ROUND = 2.2;

/** Nearly half round, the shorter way changes from moment to moment, and it would turn neither way. It goes on the way it already spins. */
function thatWayRound(off: Vec, spin: Vec): Vec {
  const angle = size(off);
  return angle > HALF_ROUND && dot(off, spin) < 0 ? scaled(off, 1 - (2 * Math.PI) / angle) : off;
}

/** Turns as fast as it must to have its front paws under it in `left` seconds. */
export function rightItself(pet: LoosePet, left: number): void {
  if (left > TURNS_WITHIN) return;
  const off = thatWayRound(turnLeft(pet, pet.yawGoal), pet.loose.spin);
  const fastest = pet.loose.touched ? ROLLS_OVER : FASTEST_TURN;
  spinTo(pet, scaled(unit(off), Math.min(fastest, size(off) / Math.max(0.03, left * 0.5))), 110 * STEP);
}

/** Let go too low to turn round, it kicks itself up first, as high as the turn needs. */
export function kickOff(pet: Pet): void {
  const height = middleOfWeight(pet.joints)[1] - pet.floor - bodyOf(pet).landsAt;
  const up = (GRAVITY * TURNS_WITHIN) / 2 - height / TURNS_WITHIN;
  shove(pet, [0, Math.max(0, up - speedOf(pet)[1]), 0]);
  // A fright: the tail is a bottle brush for a while.
  pet.fluff.at = 1.9;
}

const lowestPaw = (pet: Pet, isFront: boolean): number =>
  Math.min(...LEG.filter(({ front }) => front === isFront).map(({ first }) => pet.joints[first + 3]![1]));

/** It came down some other way than on its front paws. Then it lies there this long, in seconds, before it gets up. */
const GETS_UP_AFTER = 0.05;
/** Its back is up by at least this much, 1 being level: from there its legs do the rest. */
const RIGHT_SIDE_UP = 0.45;
/** Something keeps it from rolling over. It gets up the way it lies. */
const GIVES_UP_AFTER = 0.5;

/** Faster than this, in cm a second, it is on its way up, whatever it touches. */
const LEAVES = 40;

/** Its legs can take over: the front paws are down first, as they should be, or it lies on the floor and is the right way up. */
export function canStand(pet: LoosePet): boolean {
  if (speedOf(pet)[1] > LEAVES) return false;
  const { touched, turned } = pet.loose;
  // Which way it looks does not matter to its paws. It can turn round when it stands.
  const [ahead, up] = turned;
  const missing = turnLeft(pet, Math.atan2(ahead[2], ahead[0]));
  const front = lowestPaw(pet, true);
  const isFrontFirst = front <= lowestPaw(pet, false);
  const isOnPaws = size(missing) < 0.6 && front < pet.floor + bodyOf(pet).paw + 0.1;
  return (isFrontFirst && (isOnPaws || (touched > GETS_UP_AFTER && up[1] > RIGHT_SIDE_UP))) || touched > GIVES_UP_AFTER;
}
