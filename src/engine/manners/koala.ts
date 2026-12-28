/** The koala: whatever it is, it is too late for it. Only its voice was made for something ten times as large. */
import { callsWith } from "../moods";
import type { Pet, Want } from "../pet";
import { cowersWith } from "../sounds/acts";
import { pawAt } from "../upright";
import { during } from "../vectors";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";

/** Both arms out, for a tree or for whoever is there. */
const reaches = (pet: Pet, want: Want, up = 1.5): void => {
  want.paws = [0, 1].map((leg) => ({ leg, quick: 0.08, to: pawAt(pet, leg, [6.6, up, 2.6]) }));
};
const hugs: Moving = (want, t, pet) => {
  reaches(pet, want, 1.5 + Math.sin(t * 2.4) * 0.6);
  want.lean = Math.sin(t * 2.4) * 0.8;
};
const scratchesSlowly: Moving = (want, t, pet) => {
  Object.assign(want, { pose: "sit", eyes: 0.2, tilt: 0.24 });
  want.paws = [{ leg: 0, quick: 0.1, to: pawAt(pet, 0, [4.2, -3 + Math.sin(t * 5) * 1.5, 2.2]) }];
};

export const KOALA: Manners = {
  /** Half a second passes before the news gets there. */
  spook: inTurn(
    { for: 0.8, pose: "sit", face: { eyes: 0.4 } },
    { for: 1, pose: "sit", looks: "there", kicks: 40, says: "eek!", face: { eyes: 1.45, ears: 0.5 } },
    { for: 2, pose: "sit", looks: "there", face: { eyes: 1.2 }, moves: hugs },
    { for: 1.4, pose: "sit", looks: "you", face: { eyes: 0.4, tilt: 0.2 } },
  ),
  flinch: inTurn({ for: 0.9, pose: "sit", kicks: 30, looks: "there", face: { eyes: 1.3 } }),
  startle: inTurn({ for: 0.6, kicks: 70, says: "eek!", face: { eyes: 1.45, ears: 0.6 } }, { for: 1.5, pose: "sit", looks: "there", face: { eyes: 0.7 } }),
  /** It takes hold of your hand, and will not give it back. */
  purr: strokedWith((want, t, pet) => {
    want.pose = "sit";
    hugs(want, t * 0.6, pet);
    want.nod = -0.1;
  }, 0.95),
  cheer: inTurn({ for: 2.6, pose: "sit", looks: "you", turned: 1.05, says: "mmm!", face: { isHappy: true, eyes: 0 }, moves: hugs }),
  mope: inTurn({ for: 4.2, pose: "sleep", turned: -0.4, says: "hff", face: { eyes: 0.2, ears: 0.4 } }),
  call: callsWith((pet, want, since) => { if (since > 0 && since < 1.4) reaches(pet, want, 3); }),
  /** In and out, like a very old door. */
  roar: inTurn(
    { for: 0.9, pose: "sit", turned: 0.6, looks: "you", face: { eyes: 0.6, nod: -0.1 } },
    { for: 2.4, pose: "sit", looks: "you", says: "GRRROONK!", face: { eyes: 0 }, moves: (want, t) => {
      const loud = during(t, 0, 0.15) * (1 - during(t, 2, 2.3));
      Object.assign(want, { nod: loud * (0.42 + Math.sin(t * 9) * 0.08), mouth: loud * (0.6 + Math.sin(t * 18) * 0.25), shake: loud * Math.sin(t * 40) * 0.05 });
    } },
    { for: 1.2, pose: "sit", looks: "you", face: { eyes: 0.4, tilt: 0.16 } },
  ),
  groom: keepsOn(3.6, scratchesSlowly, 0.8),
  scratch: keepsOn(3, scratchesSlowly, 0.8),
  cower: cowersWith({ pose: "sit" }, ["mm?", "...", "zzz"]),
};
