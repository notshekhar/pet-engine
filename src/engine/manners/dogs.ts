/** Dogs jump back first and bark afterwards. Everything else they do with their whole behind. */
import { callsWith } from "../moods";
import { nearPaw, wavingPaw } from "../expressions";
import { forwardOf, sideOf } from "../frame";
import type { Pet, Want } from "../pet";
import { HIP, LEG } from "../skeleton";
import { SURPRISED } from "../surprises/acts";
import { UP, add } from "../vectors";
import { type Beat, type Manners, type Moving, inTurn, strokedWith } from "./beats";

const wags: Moving = (want, t) => { want.wiggle = Math.sin(t * 15) * 1.7; };

/** There! Its hind leg goes all by itself. */
function kicksAlong(pet: Pet, want: Want, t: number): void {
  const leg = nearPaw(pet) + 2;
  const rubs = Math.sin(t * 30) * 1.8;
  want.paws = [{ leg, quick: 0.2, to: add(add(add(pet.joints[HIP]!, sideOf(pet), LEG[leg]!.side * 7.5), forwardOf(pet), 4 + rubs), UP, 1 + rubs) }];
}

const bark = (says: string): Beat => ({ for: 0.55, pose: "bow", looks: "there", kicks: { front: 85, hind: 20 }, says, face: { eyes: 1.2, mouth: 0.7 } });

const dog = (barks: string, howls: string): Manners => ({
  spook: inTurn(
    { for: 0.6, kicks: 95, backs: 55, turned: 0.25, looks: "there", says: "!?", face: { eyes: 1.35, ears: 0.9 } },
    bark(barks), bark(barks.toUpperCase()), bark(barks),
    { for: 1.6, runs: -26, pace: "walk", pose: "sniff", looks: "there", face: { eyes: 1.1, ears: 0.4 } },
    { for: 1.4, looks: "you", turned: 0.8, face: { isHappy: true, tilt: 0.3 }, moves: wags },
  ),
  flinch: inTurn({ for: 0.6, kicks: 90, backs: 48, looks: "there", face: { eyes: 1.35, ears: 1 } }),
  startle: inTurn({ for: 0.55, kicks: 120, backs: 50, says: "yip!", face: { eyes: 1.4, ears: 1 } }, bark(barks), { for: 0.9, looks: "there", face: { isHappy: true }, moves: wags }),
  purr: strokedWith((want, t, pet) => {
    Object.assign(want, { pose: "sit", eyes: 0.15, mouth: 0.5, tilt: 0.42, nod: 0.18 });
    if (t % 3.2 > 1) kicksAlong(pet, want, t);
  }, 0.95),
  cheer: inTurn({ for: 0.45, kicks: { front: 120, hind: 40 }, looks: "you", face: { isHappy: true }, moves: wags }, { for: 0.45, kicks: { front: 120, hind: 40 }, looks: "you", says: `${barks}!`, face: { isHappy: true }, moves: wags }, { for: 1.5, looks: "you", turned: 0.9, face: { isHappy: true }, moves: wags }),
  /** Head on the floor, and only its eyes follow you. */
  mope: inTurn({ for: 0.9, looks: "you", says: howls, pose: "sit", face: { ears: 0.8, tilt: 0.2 } }, { for: 3.8, pose: "sleep", looks: "you", face: { eyes: 0.6, ears: 0.8 } }),
  call: callsWith((pet, want, since) => {
    want.pose = "sit";
    want.isHappy = true;
    if (since > 0 && since < 0.9) want.paws = [{ leg: nearPaw(pet), quick: 0.06, to: wavingPaw(pet, nearPaw(pet), since * 0.4) }];
  }),
  groom: SURPRISED.shakeOff,
});

export const DOG = dog("woof", "mmm...");
export const WOLF: Manners = { ...dog("wuff", "awoo..."), hello: inTurn({ for: 2.2, looks: "you", turned: 0.8, pose: "bow", face: { isHappy: true, ears: 0.4 }, moves: wags }) };
