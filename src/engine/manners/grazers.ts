/** What everybody has in common who stands on straight legs all day: nobody sits up, washes with a paw, or lies on its back. */
import { speak } from "../actions";
import { bodyOf } from "../animals";
import { YOU, nearPaw, wayOf } from "../expressions";
import { forwardOf, homeOf } from "../frame";
import type { Look, Pet, Want } from "../pet";
import { HIP } from "../skeleton";
import { cowersWith } from "../sounds/acts";
import { UP, add, during } from "../vectors";
import { type Beat, type Manners, type Moving, inTurn, keepsOn } from "./beats";

const farTo = (pet: Pet, side: number): Look => ({ x: pet.x + side * 120, y: pet.floor + 30, z: pet.z + 40 });

/** One front foot on the floor, again and again: at last somebody should notice. */
export function pawsGround(pet: Pet, want: Want, t: number): void {
  const beat = t * 9;
  const leg = nearPaw(pet);
  want.paws = [{ leg, quick: 0.16, to: add(add(homeOf(pet, leg), forwardOf(pet), 1.5 + Math.cos(beat) * 3), UP, Math.max(0, Math.sin(beat)) * 4) }];
}

/** They have to be down again when its behind is, in seconds. */
const KICKS_FOR = 0.24;
/** Its hind legs fly out behind it while its front ones hold. */
const kicksOut: Moving = (want, t, pet) => {
  const out = during(t, 0.02, 0.1) * (1 - during(t, 0.15, KICKS_FOR));
  want.nod = -0.3 * out;
  if (t < KICKS_FOR) want.paws = [2, 3].map((leg) => ({ leg, quick: 0.3, to: add(add(homeOf(pet, leg), forwardOf(pet), -7 * out), UP, 9 * out) }));
};

/** One buck, and the time to stand on all four again. */
export const BUCK: Beat = { for: 0.8, kicks: { front: 10, hind: 135 }, moves: kicksOut, face: { isHappy: true, eyes: 1.1, ears: 0.6 } };

/** Its nose at its own flank, where it itches. */
const nibblesFlank: Moving = (want, t, pet) => {
  const [x, y, z] = pet.joints[HIP]!;
  const nibbles = Math.sin(t * 19);
  Object.assign(want, { look: { x, y: y - 3, z: z + 9 }, eyes: 0.35, nod: -0.12 + nibbles * 0.04, mouth: Math.max(0, nibbles) * 0.25, lean: 0.5 });
};

/** A fly. Its skin twitches, a foot stamps, and there it is again. */
const shoosFly: Moving = (want, t, pet) => {
  const isTwitching = t % 1.1 < 0.35;
  Object.assign(want, { eyes: 0.6, ears: isTwitching ? 0.5 : 0, shake: isTwitching ? Math.sin(t * 46) * 0.24 : 0, lean: isTwitching ? Math.sin(t * 50) * 0.5 : 0 });
  if (t % 2.2 > 1.7) want.paws = [{ leg: nearPaw(pet) + 2, quick: 0.2, to: add(homeOf(pet, nearPaw(pet) + 2), UP, Math.sin(((t % 2.2) - 1.7) * 6.28) * 5) }];
};

/** The bars are no taller than it is. It leans on them. */
const leansOnBars: Moving = (want, t) => {
  const pushes = t % 1.6 < 0.9 ? Math.sin(t * 9) : 0;
  Object.assign(want, { look: YOU, eyes: 1.15, lean: 1 + pushes * 1.2, nod: pushes * 0.12, ears: 0.4 });
};

const nods: Moving = (want, t, pet) => {
  Object.assign(want, { look: YOU, isHappy: true, pose: "alert", nod: Math.sin(t * 6.5) * 0.32 });
  if (t > 1.4) pawsGround(pet, want, t);
};

export const GRAZER: Manners = {
  stretch: inTurn({ for: 1, pose: "droop", face: { eyes: 0.3, nod: 0.2, mouth: 0.3 } }, { for: 0.8, pose: "alert", face: { eyes: 0.6 }, moves: (want, t) => { want.shake = Math.sin(t * 34) * 0.25; } }),
  lookOut: keepsOn(4.6, (want, t, pet) => Object.assign(want, { pose: "alert", eyes: 1.15, look: t < 1.7 ? farTo(pet, wayOf(pet)) : t < 3.4 ? farTo(pet, -wayOf(pet)) : YOU }), 0.7),
  groom: keepsOn(3.4, nibblesFlank, 0.25),
  scratch: keepsOn(3, shoosFly, 0.3),
  hello: (pet, action, want, world) => {
    speak(pet, action, want, bodyOf(pet).voice);
    return keepsOn(2.6, nods, 1.05)(pet, action, want, world);
  },
  rattle: (pet, action, want, world) => {
    if (action.t % 2 > 1) speak(pet, action, want, bodyOf(pet).voice);
    return keepsOn(3.5, leansOnBars, 1.1)(pet, action, want, world);
  },
  cower: cowersWith({ pose: "brace" }, ["...", "hff", "?!", "hrrr"]),
  /** If you do not see them, they do not see you. */
  coverEyes: inTurn({ for: 4, pose: "droop", turned: -0.8, looks: "there", face: { eyes: 0, ears: 1, isAfraid: true }, moves: (want, t) => { want.look = null; want.lean = Math.sin(t * 58) * 0.3; } }, { for: 1.2, pose: "alert", looks: "there", face: { eyes: 1.3, ears: 0.4 } }),
  flinch: inTurn({ for: 0.35, pose: "alert", kicks: 80, looks: "there", face: { eyes: 1.35, ears: 1 } }, { for: 0.5, pose: "brace", backs: 40, looks: "there", face: { eyes: 1.3, ears: 0.5 } }),
};
