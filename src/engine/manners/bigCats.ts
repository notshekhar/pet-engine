/** Lion, tiger and panther. Whatever that was, it had better be sorry. They do not purr either: a tiger says chuff. */
import { callsWith } from "../moods";
import { nearPaw } from "../expressions";
import { forwardOf } from "../frame";
import type { Pet, Want } from "../pet";
import { CHEST } from "../skeleton";
import { cowersWith } from "../sounds/acts";
import { UP, add } from "../vectors";
import { type Manners, inTurn, strokedWith } from "./beats";

/** One paw, as large as a plate, and it is not meant as a greeting. */
function swipes(want: Want, t: number, pet: Pet): void {
  const swing = Math.sin(Math.min(1, t / 0.45) * Math.PI);
  want.paws = [{ leg: nearPaw(pet), quick: 0.2, to: add(add(pet.joints[CHEST]!, forwardOf(pet), 5 + swing * 6), UP, 1 - (t / 0.45) * 6) }];
}
const snarl = { eyes: 0.7, ears: 0.9, mouth: 0.65 } as const;

const bigCat = (growls: string, calls: string): Manners => ({
  spook: inTurn(
    { for: 1.1, pose: "crouch", turned: 0.25, looks: "there", says: growls, face: snarl },
    { for: 0.5, pose: "stand", looks: "there", face: snarl, moves: swipes },
    { for: 1.6, pose: "crouch", looks: "there", face: { ...snarl, mouth: 0.3 }, backs: 8 },
    { for: 1.6, pose: "sit", looks: "you", turned: 0.6, face: { eyes: 0.6, nod: 0.12 } },
  ),
  flinch: inTurn({ for: 0.7, pose: "crouch", looks: "there", face: { ...snarl, eyes: 1.2 } }),
  startle: inTurn({ for: 0.7, pose: "crouch", looks: "there", says: growls, face: { ...snarl, eyes: 1.2 } }, { for: 0.5, looks: "there", face: snarl, moves: swipes }, { for: 0.8, looks: "there", face: { eyes: 0.8, ears: 0.3 } }),
  /** Its whole heavy head goes into your hand, and pushes. */
  purr: strokedWith((want, t) => {
    const side = Math.sin(t * 1.7);
    Object.assign(want, { pose: "loaf", tilt: side * 0.6, nod: -0.1 - Math.abs(side) * 0.16, lean: side * 1.4, ears: 0.4 });
  }, 0.95),
  /** It has known all along that this would go well. */
  cheer: inTurn({ for: 1.4, pose: "sit", looks: "you", turned: 0.8, says: calls, face: { nod: 0.3, mouth: 0.6, eyes: 0.4 } }, { for: 1.4, pose: "sit", looks: "you", face: { nod: 0.18, eyes: 0, isHappy: true } }),
  mope: inTurn({ for: 1, looks: "you", says: "hff", face: { eyes: 0.6, ears: 0.5 } }, { for: 3.8, pose: "sleep", turned: 0.3, face: { eyes: 0.35, ears: 0.4 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1) Object.assign(want, { nod: 0.25, mouth: 0.6, ears: 0.3 }); }),
  /** It does not hide. It is only lying down, and it does not like it. */
  cower: cowersWith({ pose: "crouch" }, ["grrr", "...", "hrrr"]),
});

export const LION = bigCat("RRROAR!", "ROAR!");
export const TIGER = bigCat("GRRRAH!", "chuff!");
/** One that is black, and thinks that nobody has seen it. */
export const PANTHER: Manners = {
  ...bigCat("KHHHH!", "rrraw!"),
  startle: inTurn({ for: 0.5, pose: "crouch", kicks: 110, says: "KHHH!", face: snarl }, { for: 1.5, pose: "crouch", looks: "there", backs: 14, face: { eyes: 1, ears: 0.8 } }),
};
