/** The fox: half a dog and half a cat, and it laughs about both. */
import { callsWith } from "../moods";
import { type Manners, type Moving, inTurn, strokedWith } from "./beats";

const wriggles: Moving = (want, t) => Object.assign(want, { wiggle: Math.sin(t * 14) * 1.8, lean: Math.sin(t * 14 + 1.5) * 0.7 });

export const FOX: Manners = {
  /** Straight up, and then it was never here. */
  spook: inTurn(
    { for: 0.6, kicks: 185, looks: "there", turned: 0.3, says: "!!", face: { eyes: 1.4, ears: 1 } },
    { for: 2.4, runs: 60, pace: "walk", pose: "crouch", face: { eyes: 1.2, ears: 0.8 } },
    { for: 1.4, pose: "crouch", looks: "there", turned: -0.3, face: { eyes: 1.2, ears: 0.2 } },
    { for: 1.1, looks: "you", pose: "sit", turned: 0.7, says: "heh", face: { isHappy: true, tilt: 0.3 } },
  ),
  flinch: inTurn({ for: 0.55, kicks: 150, looks: "there", face: { eyes: 1.4, ears: 1 } }),
  startle: inTurn({ for: 0.7, kicks: 190, says: "YIP!", face: { eyes: 1.4, ears: 1 } }, { for: 1.3, pose: "crouch", looks: "there", face: { eyes: 1.2, ears: 0.7 } }),
  /** Flat, ears back, tail going, and it laughs at you. */
  purr: strokedWith((want, t, pet) => {
    Object.assign(want, { pose: "loaf", ears: 1, mouth: 0.4 + Math.sin(t * 24) * 0.28, nod: 0.12, tilt: Math.sin(t * 2.2) * 0.3 });
    wriggles(want, t, pet);
  }),
  cheer: inTurn({ for: 0.45, kicks: 140, looks: "you", face: { isHappy: true } }, { for: 0.45, kicks: 160, says: "yip yip!", face: { isHappy: true, mouth: 0.5 } }, { for: 1.4, pose: "bow", looks: "you", turned: 0.7, face: { isHappy: true, ears: 0.5 }, moves: wriggles }),
  mope: inTurn({ for: 1, looks: "you", says: "hmph", face: { ears: 0.7 } }, { for: 3.6, pose: "sleep", turned: -0.5, face: { eyes: 0.35, ears: 0.6 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1) Object.assign(want, { pose: "stand", nod: 0.3, mouth: 0.6, ears: 0.6 }); }),
};
