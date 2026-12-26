/**
 * The elephant. Nothing here ever leaves the floor. Its ears go out like two doors, and then it comes at you, and stops.
 * With its trunk it throws dust over its own back.
 */
import { callsWith } from "../moods";
import { wayOf } from "../expressions";
import { jump } from "../leap";
import type { Pet } from "../pet";
import { HEAD, HIP } from "../skeleton";
import { type Act } from "../actions";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";
import { GRAZER } from "./grazers";

/** Ears spread: laid back by less than nothing. */
const WIDE = -0.9;
const trumpets = { mouth: 0.8, nod: 0.42, ears: WIDE, eyes: 0.5 } as const;

/** From the floor over its shoulder, and most of it stays there. */
const throwsDust: Moving = (want, t, pet) => {
  const isUp = t % 1.5 > 0.8;
  Object.assign(want, { nod: isUp ? 0.55 : -0.42, eyes: isUp ? 0 : 0.7, ears: isUp ? -0.4 : 0.2 });
  if (isUp && Math.floor(t * 14) !== Math.floor((t - 1 / 240) * 14)) dustOver(pet, t);
};
function dustOver(pet: Pet, t: number): void {
  const [from, to] = [pet.joints[HEAD]!, pet.joints[HIP]!];
  const part = (t * 3.7) % 1;
  pet.puffs.push({ says: "dust", x: from[0] + (to[0] - from[0]) * part, y: from[1] + 8, z: from[2] + 5, t: 0.9, way: -wayOf(pet) });
}

/** One heavy foot, then the other. That is as high as it gets. */
const treads = inTurn({ for: 1.4, pose: "alert", looks: "you", face: { ...trumpets, isHappy: true }, says: "toot!", moves: (want, t) => { want.lean = Math.sin(t * 9) * 2.2; want.wiggle = -want.lean; } });
/** It gets on and off things, because it must. For joy it stays where it is. */
const jumps: Act = (pet, action, want, world) => (action.to ? jump : treads)(pet, action, want, world);

export const ELEPHANT: Manners = {
  ...GRAZER,
  jump: jumps,
  spook: inTurn(
    { for: 0.8, pose: "alert", turned: 0.3, looks: "there", says: "!", face: { eyes: 1.25, ears: WIDE } },
    { for: 1.1, pose: "alert", looks: "there", says: "PRAAAH!", face: trumpets },
    { for: 1.8, runs: -45, pace: "trot", looks: "there", face: { ears: WIDE, eyes: 1.1 } },
    { for: 1.2, pose: "alert", looks: "there", face: { ears: WIDE }, moves: (want, t) => { want.shake = Math.sin(t * 9) * 0.3; } },
    { for: 1, looks: "you", says: "hmpf", face: { isHappy: true } },
  ),
  flinch: inTurn({ for: 0.8, pose: "brace", looks: "there", backs: 14, face: { ears: WIDE, eyes: 1.35 } }),
  startle: inTurn({ for: 0.9, pose: "brace", looks: "there", backs: 24, says: "toot?!", face: { ...trumpets, eyes: 1.4 } }, { for: 1.2, pose: "alert", looks: "there", face: { ears: WIDE, eyes: 1.15 } }),
  /** You feel it more than you hear it. */
  purr: strokedWith((want, t) => Object.assign(want, { pose: "droop", eyes: 0.3, ears: Math.sin(t * 2.4) * -0.5, lean: Math.sin(t * 1.2) * 1.4, wiggle: Math.sin(t * 1.2 + 0.6), nod: Math.sin(t * 1.2) * 0.06 })),
  cheer: inTurn({ for: 1.1, pose: "alert", looks: "you", says: "TOOOT!", face: { ...trumpets, isHappy: true } }, { for: 1.9, looks: "you", face: { isHappy: true, eyes: 0.4 }, moves: (want, t) => Object.assign(want, { lean: Math.sin(t * 5) * 2, wiggle: -Math.sin(t * 5) * 1.4, ears: Math.sin(t * 10) * -0.6 }) }),
  mope: inTurn({ for: 4.4, pose: "droop", turned: 0.2, says: "...", face: { eyes: 0.4, ears: 0.5 }, moves: (want, t) => { want.lean = Math.sin(t * 1.3) * 1.2; } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.2) Object.assign(want, { pose: "alert" }, trumpets); }),
  groom: keepsOn(4.5, throwsDust, 0.3),
  stretch: inTurn({ for: 1.7, pose: "alert", turned: 0.4, face: { nod: 0.6, mouth: 0.4, ears: -0.5, eyes: 0.3 } }),
};
