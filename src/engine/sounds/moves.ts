/**
 * How they move to music. `beat` counts them, and `part` is how much of the way to the next one is over.
 * Snowball, a cockatoo, has fourteen moves of his own and changes them all the time (Keehn et al., 2019). So do these.
 */
import { facing, wayOf } from "../expressions";
import { homeOf } from "../frame";
import type { Pet, Want } from "../pet";
import { UP, add } from "../vectors";

export type Move = (pet: Pet, want: Want, beat: number, part: number) => void;

/** 1 on the beat, -1 between two of them. */
export const pulse = (part: number): number => Math.cos(part * Math.PI * 2);
export const sideOn = (beat: number): number => (beat % 2 ? 1 : -1);

/** After this much of a beat the foot is on the floor again. Later, and the other one would leave it too early: then nothing holds its chest. */
const LANDS_BY = 0.82;
/** One foot comes up on the beat, so many cm, and is down before the next one. */
export function lifted(pet: Pet, leg: number, part: number, high: number): NonNullable<Want["paws"]>[number] {
  const isDown = part > LANDS_BY;
  return { leg, quick: isDown ? 0.4 : 0.14, to: add(homeOf(pet, leg), UP, isDown ? 0 : Math.sin((part / LANDS_BY) * Math.PI) * high) };
}

/** Head only, like somebody who is far too cool to dance. */
export const nods: Move = (_pet, want, beat, part) => {
  Object.assign(want, { pose: "sit", nod: -0.05 - pulse(part) * 0.24, tilt: sideOn(Math.floor(beat / 2)) * 0.2, eyes: 0.45 });
};
/** Down into the knees on each beat, and from one side to the other. */
export const swings: Move = (_pet, want, beat, part) => {
  Object.assign(want, { dip: 0.6 + pulse(part) * 0.8, lean: sideOn(beat) * 1.3, wiggle: sideOn(beat) * -2.2, tilt: sideOn(beat) * -0.2 });
};
/** One front paw after the other. */
export const steps: Move = (pet, want, beat, part) => {
  const leg = beat % 2;
  Object.assign(want, { nod: -pulse(part) * 0.1, lean: sideOn(beat) * 0.6, paws: [lifted(pet, leg, part, 4.6)] });
};
/** Its behind goes one way and its nose the other, two beats each. */
export const twists: Move = (pet, want, beat, part) => {
  const side = sideOn(Math.floor(beat / 2));
  pet.yawGoal = facing(wayOf(pet), 0.95 + side * 0.4);
  Object.assign(want, { dip: 0.5 + pulse(part) * 0.7, wiggle: side * 2.4, tilt: side * 0.26, nod: -pulse(part) * 0.12 });
};
/** The whole head, down on every beat and thrown back in between. That is what guitars are for. */
export const bangs: Move = (_pet, want, _beat, part) => {
  Object.assign(want, { dip: 0.9 + pulse(part) * 0.7, nod: -0.06 - pulse(part) * 0.42, eyes: 0.15, ears: 0.3 });
};
/** Front down, front up: the chest pumps, and the behind waits in the air. */
export const pumps: Move = (_pet, want, beat, part) => {
  Object.assign(want, { pose: "crouch", dip: pulse(part) * 1.1, wiggle: sideOn(beat) * 1.6, nod: pulse(part) * 0.16 });
};
/** Slowly from one side to the other, two beats each, with its eyes nearly closed. */
export const sways: Move = (_pet, want, beat, part) => {
  const side = Math.sin(((beat % 4) + part) * Math.PI * 0.5);
  Object.assign(want, { lean: side * 1.5, tilt: side * 0.3, wiggle: side * 0.9, eyes: 0.3 });
};
/** Its head goes round and round, once in two beats. */
export const circles: Move = (_pet, want, beat, part) => {
  const turn = ((beat % 2) + part) * Math.PI;
  Object.assign(want, { nod: Math.cos(turn) * -0.3, tilt: Math.sin(turn) * 0.38, lean: Math.sin(turn) * 0.8, dip: 0.4, eyes: 0.5 });
};
/** Down on one beat, and up on the next, as far as it goes. */
export const bobs: Move = (_pet, want, beat, part) => {
  const isDown = beat % 2 === 0;
  Object.assign(want, { pose: isDown ? "crouch" : "alert", nod: isDown ? -0.12 : 0.12, tilt: sideOn(Math.floor(beat / 2)) * 0.16, dip: pulse(part) * 0.3 });
};
/** Two beats from side to side, and for the next two its head flies. */
export const shakes: Move = (pet, want, beat, part) => {
  if (beat % 4 < 2) return swings(pet, want, beat, part);
  Object.assign(want, { shake: Math.sin(part * Math.PI * 4) * 0.34, nod: -0.16, dip: 0.8, eyes: 0, ears: 0.4 });
};
/** All its weight on one side for two beats, and the paw of the other side hangs in the air. */
export const leans: Move = (pet, want, beat, part) => {
  const half = Math.floor(beat / 2);
  const leg = half % 2;
  Object.assign(want, { lean: sideOn(half) * 1.4, tilt: sideOn(half) * 0.3, nod: -pulse(part) * 0.12, paws: [{ leg, quick: 0.1, to: add(homeOf(pet, leg), UP, 3 + pulse(part) * 0.9) }] });
};

/** Eyes closed, from side to side. */
export const rocks: Move = (_pet, want, beat, part) => {
  const side = sideOn(beat) * Math.sin(part * Math.PI);
  Object.assign(want, { pose: "sit", eyes: 0, lean: side * 1.1, tilt: side * 0.34, nod: 0.06 });
};
