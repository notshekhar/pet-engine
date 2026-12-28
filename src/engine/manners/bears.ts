/** Panda, red panda, raccoon and koala: they have hands, or something like them, and sit on their behinds to use them. */
import type { Act } from "../actions";
import { callsWith } from "../moods";
import type { Pet, Want } from "../pet";
import { cowersWith } from "../sounds/acts";
import { type Vec, during } from "../vectors";
import { pawAt } from "../upright";
import { WILD_TRICKS } from "../wild";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";

const hands = (pet: Pet, want: Want, where: (leg: number) => Vec, quick = 0.1): void => {
  want.paws = [0, 1].map((leg) => ({ leg, quick, to: pawAt(pet, leg, where(leg)) }));
};

const waves: Moving = (want, t, pet) => hands(pet, want, (leg) => [5, 4 + Math.sin(t * 9 + leg * Math.PI) * 2.6, 3.6]);
/** One hand over the other, very thoroughly. */
const washesHands: Moving = (want, t, pet) => {
  want.pose = "sit";
  want.nod = -0.34;
  hands(pet, want, (leg) => [6.4 + Math.sin(t * 13 + leg * Math.PI) * 1.2, -2.2 + Math.cos(t * 13 + leg * Math.PI) * 0.8, 0.8], 0.16);
};
const scratchesBelly: Moving = (want, t, pet) => {
  Object.assign(want, { pose: "sit", eyes: 0.25, nod: 0.1, tilt: 0.2 });
  hands(pet, want, () => [4.4, -3.4 + Math.sin(t * 15) * 1.4, 1.8], 0.14);
};

/** It does not run. It sits down, and hopes that this was all. */
export const PANDA: Manners = {
  spook: inTurn(
    { for: 0.35, kicks: 55, looks: "there", turned: 0.6, says: "oh!", face: { eyes: 1.45 } },
    { for: 1.5, pose: "sit", looks: "there", says: "oof", face: { eyes: 1.35, ears: 0.5 } },
    { for: 1.7, pose: "sit", looks: "there", face: { eyes: 0, ears: 0.8, isAfraid: true }, moves: (want, t, pet) => { want.look = null; hands(pet, want, () => [7.4, 6.6 * during(t, 0, 0.3), 2.2]); } },
    { for: 1.2, pose: "sit", looks: "you", face: { tilt: 0.3, eyes: 1.1 } },
  ),
  flinch: inTurn({ for: 0.8, pose: "sit", kicks: 40, looks: "there", face: { eyes: 1.4 } }),
  startle: inTurn({ for: 0.5, kicks: 70, says: "oh!", face: { eyes: 1.45 } }, { for: 1.5, pose: "sit", looks: "there", says: "oof", face: { eyes: 1.3 } }),
  /** On its back, all four in the air. */
  purr: strokedWith((want, t) => {
    want.pose = "loaf";
    if (t > 0.6) Object.assign(want, { flop: 1, tilt: 0.8 + Math.sin(t * 2.2) * 0.2, wiggle: Math.sin(t * 3) * 1.2 });
  }, 0.45),
  cheer: inTurn({ for: 2.6, pose: "sit", looks: "you", turned: 1.1, says: "yay!", face: { isHappy: true, eyes: 0 }, moves: waves }),
  mope: inTurn({ for: 1, pose: "sit", looks: "you", says: "mm.", face: { eyes: 0.6 } }, { for: 3.8, pose: "sploot", turned: 0.3, face: { eyes: 0.35, nod: -0.2 } }),
  call: callsWith((pet, want, since) => { if (since > 0 && since < 1.6) waves(want, since, pet); }),
  groom: keepsOn(3.4, scratchesBelly, 0.95),
  cower: cowersWith({ pose: "sit" }, ["mm?", "...", "oh no"]),
};

export const RED_PANDA: Manners = {
  spook: WILD_TRICKS.armsUp,
  startle: inTurn({ for: 0.5, kicks: 130, says: "!!", face: { eyes: 1.4, ears: 0.8 } }, { for: 1.7, pose: "sit", looks: "there", says: "rawr?", face: { eyes: 1.3 }, moves: (want, _t, pet) => hands(pet, want, () => [2.6, 5, 5]) }),
  purr: strokedWith((want, t) => Object.assign(want, { pose: "loaf", eyes: 0, tilt: Math.sin(t * 1.6) * 0.4, wiggle: Math.sin(t * 3.2), nod: 0.1 })),
  /** It claps, and is surprised by it. */
  cheer: inTurn({ for: 2.4, pose: "sit", looks: "you", turned: 1.1, says: "wheek!", face: { isHappy: true }, moves: (want, t, pet) => hands(pet, want, () => [6.4, 1 + Math.sin(t * 5) * 0.6, 0.6 + Math.abs(Math.sin(t * 11)) * 2.8], 0.22) }),
  mope: inTurn({ for: 1, looks: "you", says: "huff", face: { ears: 0.6 } }, { for: 3.8, pose: "sleep", turned: -0.4, face: { eyes: 0.3, ears: 0.5 } }),
  call: callsWith((pet, want, since) => { if (since > 0 && since < 1.4) hands(pet, want, () => [2.6, 5.4, 5]); }),
};

const arches: Act = inTurn(
  { for: 1.3, pose: "arch", turned: 0.2, looks: "there", says: "CHRRRR!", backs: 16, face: { eyes: 1.25, ears: 0.8, mouth: 0.6 } },
  { for: 0.4, kicks: { front: 80, hind: 0 }, looks: "there", pose: "arch", face: { eyes: 1.2, ears: 0.8, mouth: 0.6 } },
  { for: 1.4, runs: 45, pace: "trot", face: { eyes: 1.2, ears: 0.4 } },
  { for: 1.6, turned: 0.8, looks: "there", face: { eyes: 1.1 }, moves: washesHands },
);

/** All bark, and then it was never there, and what it had in its hands is gone. */
export const RACCOON: Manners = {
  spook: arches,
  flinch: inTurn({ for: 0.6, pose: "arch", kicks: 60, looks: "there", face: { eyes: 1.35, ears: 0.8 } }),
  startle: inTurn({ for: 0.5, pose: "arch", kicks: 110, says: "CHRR!", face: { eyes: 1.4, ears: 0.9, mouth: 0.5 } }, { for: 1.4, looks: "there", moves: washesHands, face: { eyes: 1.2 } }),
  purr: strokedWith((want, t, pet) => {
    washesHands(want, t * 0.6, pet);
    Object.assign(want, { eyes: 0.15, nod: 0.08, tilt: Math.sin(t * 2) * 0.24 });
  }, 0.95),
  cheer: inTurn({ for: 2.4, looks: "you", turned: 1, says: "hehehe", face: { isHappy: true, tilt: 0.2 }, moves: (want, t, pet) => { washesHands(want, t, pet); want.nod = 0.05; } }),
  mope: inTurn({ for: 1, looks: "you", says: "chrr.", face: { ears: 0.6 } }, { for: 3.4, pose: "loaf", turned: -0.5, face: { eyes: 0.4, ears: 0.6 } }),
  call: callsWith((pet, want, since) => { if (since > 0 && since < 1.4) hands(pet, want, () => [7, 1 + Math.sin(since * 12) * 1.2, 1.6]); }),
  groom: keepsOn(3.6, washesHands, 0.95),
};

/** Both arms round itself, for want of a tree. */
const holdsOn: Moving = (want, _t, pet) => {
  want.pose = "sit";
  hands(pet, want, (leg) => [6.6, -1 + leg * 1.4, 0.2], 0.12);
};

/** By the time it has noticed, it is over. */
export const KOALA: Manners = {
  spook: inTurn(
    { for: 0.9, pose: "sit", looks: "you", turned: 0.8, face: { eyes: 0.5 } },
    { for: 1.6, looks: "there", says: "grk?", face: { eyes: 1.4, ears: -0.3 }, moves: holdsOn },
    { for: 2, looks: "there", face: { eyes: 0.9, tilt: 0.24 }, moves: holdsOn },
    { for: 1.6, says: "eh.", face: { eyes: 0.15, nod: -0.2 }, moves: holdsOn },
  ),
  flinch: inTurn({ for: 1, looks: "there", face: { eyes: 1.35, ears: -0.4 }, moves: holdsOn }),
  startle: inTurn({ for: 0.4, kicks: 45, says: "GRONK?!", face: { eyes: 1.45, ears: -0.4 } }, { for: 1.8, looks: "there", face: { eyes: 1.25 }, moves: holdsOn }),
  /** Holds on to you, and is asleep before you are done. */
  purr: strokedWith((want, t, pet) => {
    holdsOn(want, t, pet);
    Object.assign(want, { nod: -0.1 - Math.min(0.2, t * 0.04), tilt: 0.2 + Math.sin(t * 1.1) * 0.16, ears: 0.2 });
  }, 0.95),
  /** One arm. Two would be a lot. */
  cheer: inTurn({ for: 2.4, pose: "sit", looks: "you", turned: 1.05, says: "gronk!", face: { isHappy: true, eyes: 0.5, tilt: 0.2 }, moves: (want, t, pet) => { want.paws = [{ leg: 0, quick: 0.08, to: pawAt(pet, 0, [4.4, 4.6 + Math.sin(t * 6) * 1.4, 4]) }]; } }, { for: 1.2, pose: "sit", says: "phew", face: { eyes: 0.3 } }),
  mope: inTurn({ for: 1, pose: "sit", looks: "you", says: "grk.", face: { eyes: 0.5, ears: 0.5 } }, { for: 3.8, turned: -0.6, face: { eyes: 0.2, nod: -0.3, ears: 0.5 }, moves: holdsOn }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.8) Object.assign(want, { pose: "sit", mouth: 0.4 + Math.sin(since * 9) * 0.25, nod: 0.3 }); }),
  groom: keepsOn(4, scratchesBelly, 0.95),
  cower: cowersWith({ pose: "sit" }, ["grk", "...", "eh?"]),
};
