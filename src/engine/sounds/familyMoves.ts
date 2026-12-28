/** Moves that only one family has: an elephant dances with its ears, and a giraffe with its neck. */
import type { Family } from "../families";
import { facing, wayOf } from "../expressions";
import { type Move, lifted, pulse, sideOn } from "./moves";

/** Elbows down, and the behind does the dancing. */
const wagsBehind: Move = (_pet, want, beat, part) => {
  Object.assign(want, { pose: "bow", wiggle: sideOn(beat) * 2.6, nod: -pulse(part) * 0.1, tilt: sideOn(Math.floor(beat / 2)) * 0.22 });
};
/** All of its behind, twice on every beat. */
const wags: Move = (_pet, want, beat, part) => {
  Object.assign(want, { wiggle: Math.sin(part * Math.PI * 4) * 2.4, dip: 0.4 + pulse(part) * 0.5, tilt: sideOn(Math.floor(beat / 2)) * 0.24 });
};
/** Low, and one shoulder after the other comes up, the way it goes through tall grass. */
const rollsShoulders: Move = (_pet, want, beat, part) => {
  Object.assign(want, { pose: "crouch", lean: sideOn(beat) * Math.sin(part * Math.PI) * 2.2, wiggle: sideOn(beat) * -1.2, eyes: 0.6 });
};
/** Up and down with its nose, twice on every beat, and its ears fly. */
const twitches: Move = (_pet, want, beat, part) => {
  Object.assign(want, { pose: beat % 4 < 2 ? "crouch" : "alert", nod: Math.sin(part * Math.PI * 4) * 0.2, ears: 0.5 + Math.sin(part * Math.PI * 4) * 0.5, tilt: sideOn(Math.floor(beat / 2)) * 0.2 });
};
/** From one foot to the other with all its weight. There is much of it. */
const rumbles: Move = (_pet, want, beat, part) => {
  const side = sideOn(beat) * Math.sin(part * Math.PI);
  Object.assign(want, { lean: side * 2.2, wiggle: side * 2.4, tilt: side * -0.24, dip: 0.6 });
};
/** On the spot, one front foot after the other, and higher than it has to: that is what horses are taught for years. */
const piaffes: Move = (pet, want, beat, part) => {
  const leg = beat % 2;
  Object.assign(want, { pose: "alert", nod: -0.24, lean: sideOn(beat) * 0.4, paws: [lifted(pet, leg, part, 6.4)] });
};
/** So that its mane flies. */
const tosses: Move = (_pet, want, beat, part) => {
  Object.assign(want, { nod: pulse(part) * 0.4, shake: sideOn(beat) * Math.sin(part * Math.PI) * 0.3, dip: 0.3 });
};
/** Its whole neck, from one side over the top to the other. */
const swingsNeck: Move = (_pet, want, beat, part) => {
  const turn = ((beat % 4) + part) * Math.PI * 0.5;
  Object.assign(want, { shake: Math.sin(turn) * 0.7, tilt: Math.sin(turn) * 0.3, nod: Math.cos(turn * 2) * 0.16, wiggle: Math.sin(turn) * -1 });
};
/** Look at that: it turns its behind to you, and that is where the music is. */
const showsBehind: Move = (pet, want, beat, part) => {
  pet.yawGoal = facing(wayOf(pet), beat % 8 < 6 ? -0.5 : 0.95);
  Object.assign(want, { wiggle: Math.sin(part * Math.PI * 4) * 2.6, dip: 0.5 });
};
/** Its ears are two fans, and its trunk goes up on every other beat. */
const flapsEars: Move = (_pet, want, beat, part) => {
  Object.assign(want, { ears: -0.45 - pulse(part) * 0.45, lean: sideOn(beat) * 1.8, wiggle: sideOn(beat) * -1.4, nod: beat % 2 ? 0.3 : -0.1 });
};

/** Its head and its chest, up and down twice on every beat, the way lizards say that this is their stone. */
const bobs: Move = (_pet, want, beat, part) => {
  Object.assign(want, { nod: Math.sin(part * Math.PI * 4) * 0.24, dip: 0.5 + Math.sin(part * Math.PI * 4) * 0.5, tilt: sideOn(Math.floor(beat / 4)) * 0.16 });
};
/** Its head, a little, and on every other beat. That is all it takes. */
const barelyNods: Move = (_pet, want, beat, part) => {
  Object.assign(want, { eyes: 0.4, nod: beat % 2 ? 0 : -pulse(part) * 0.14, tilt: sideOn(Math.floor(beat / 4)) * 0.1 });
};

export const OWN_MOVES: Record<Family, readonly Move[]> = {
  cat: [wagsBehind, rollsShoulders],
  bigCat: [rollsShoulders, rumbles],
  dog: [wags, wagsBehind],
  fox: [wagsBehind, twitches],
  nibbler: [twitches, wags],
  bear: [rumbles, showsBehind],
  horse: [piaffes, tosses],
  herd: [swingsNeck, piaffes],
  pig: [showsBehind, wags],
  elephant: [flapsEars, rumbles],
  capybara: [barelyNods, rumbles],
  reptile: [bobs, barelyNods],
};
