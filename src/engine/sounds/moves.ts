/** How they move to music. `beat` counts them, and `part` is how much of the way to the next one is over. */
import { facing, wayOf } from "../expressions";
import { homeOf } from "../frame";
import type { Pet, Want } from "../pet";
import { UP, add } from "../vectors";

type Move = (pet: Pet, want: Want, beat: number, part: number) => void;

/** 1 on the beat, -1 between two of them. */
export const pulse = (part: number): number => Math.cos(part * Math.PI * 2);
export const sideOn = (beat: number): number => (beat % 2 ? 1 : -1);

/** Head only, like somebody who is far too cool to dance. */
const nods: Move = (_pet, want, beat, part) => {
  Object.assign(want, { pose: "sit", nod: -0.05 - pulse(part) * 0.24, tilt: sideOn(Math.floor(beat / 2)) * 0.2, eyes: 0.45 });
};
/** Down into the knees on each beat, and from one side to the other. */
const swings: Move = (_pet, want, beat, part) => {
  Object.assign(want, { dip: 0.6 + pulse(part) * 0.8, lean: sideOn(beat) * 1.3, wiggle: sideOn(beat) * -2.2, tilt: sideOn(beat) * -0.2 });
};
/** One front paw after the other. */
const steps: Move = (pet, want, beat, part) => {
  const leg = beat % 2;
  Object.assign(want, { nod: -pulse(part) * 0.1, lean: sideOn(beat) * 0.6, paws: [{ leg, quick: 0.09, to: add(homeOf(pet, leg), UP, Math.sin(part * Math.PI) * 4.6) }] });
};
/** Its behind goes one way and its nose the other, two beats each. */
const twists: Move = (pet, want, beat, part) => {
  const side = sideOn(Math.floor(beat / 2));
  pet.yawGoal = facing(wayOf(pet), 0.95 + side * 0.4);
  Object.assign(want, { dip: 0.5 + pulse(part) * 0.7, wiggle: side * 2.4, tilt: side * 0.26, nod: -pulse(part) * 0.12 });
};
export const MOVES: readonly Move[] = [nods, swings, steps, twists];

/** Eyes closed, from side to side. */
export const rocks: Move = (_pet, want, beat, part) => {
  const side = sideOn(beat) * Math.sin(part * Math.PI);
  Object.assign(want, { pose: "sit", eyes: 0, lean: side * 1.1, tilt: side * 0.34, nod: 0.06 });
};
