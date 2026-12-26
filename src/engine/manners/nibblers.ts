/** Everybody eats them, and they know it. A rabbit does not move, until it does. A rat is somewhere else by then. */
import { callsWith } from "../moods";
import { nearPaw } from "../expressions";
import { homeOf } from "../frame";
import { UP, add } from "../vectors";
import { cowersWith } from "../sounds/acts";
import { type Beat, type Manners, type Moving, inTurn, strokedWith } from "./beats";

const wrinklesNose: Moving = (want, t) => { want.nod = (want.nod ?? 0) + Math.sin(t * 21) * 0.035; };
/** Its head one way and its behind the other, while it is in the air. */
const twists: Moving = (want, t) => {
  const twist = Math.sin(t * 13);
  Object.assign(want, { wiggle: twist * 3.6, shake: twist * -0.6 });
};
const leaps = (kicks: number): Beat => ({ for: 0.5, kicks, face: { isHappy: true, eyes: 1.1 }, moves: twists });

export const RABBIT: Manners = {
  spook: inTurn(
    { for: 1.3, pose: "loaf", looks: "there", turned: 0.4, face: { eyes: 1.4, ears: 1 } },
    { for: 1.4, runs: 58, face: { eyes: 1.3, ears: 0.8 } },
    { for: 0.8, runs: -24, face: { eyes: 1.3, ears: 0.8 } },
    { for: 1.4, runs: 58, face: { eyes: 1.3, ears: 0.8 } },
    { for: 1.6, pose: "sit", looks: "there", says: "thump", face: { eyes: 1.25 }, moves: (want, t, pet) => { if (t < 0.5) want.paws = [{ leg: nearPaw(pet) + 2, quick: 0.3, to: add(homeOf(pet, nearPaw(pet) + 2), UP, Math.max(0, Math.sin(t * 25)) * 5) }]; } },
  ),
  flinch: inTurn({ for: 0.4, kicks: 100, face: { eyes: 1.4, ears: 1 } }, { for: 0.5, pose: "loaf", looks: "there", face: { eyes: 1.4, ears: 1 } }),
  startle: inTurn({ for: 0.6, kicks: 170, says: "!!", face: { eyes: 1.4, ears: 1 } }, { for: 1.5, pose: "loaf", looks: "there", face: { eyes: 1.4, ears: 1 } }),
  /** Poured out over the floor. */
  purr: strokedWith((want, t, pet) => {
    Object.assign(want, { pose: "sleep", eyes: 0.2, ears: 0.9, look: null, nod: -0.05 });
    wrinklesNose(want, t, pet);
  }, 0.6),
  cheer: inTurn(leaps(140), leaps(165), { for: 1.2, pose: "sit", looks: "you", turned: 0.95, face: { isHappy: true }, moves: wrinklesNose }),
  /** Its back to you. That is the worst a rabbit can say. */
  mope: inTurn({ for: 4.2, pose: "loaf", turned: -0.95, says: "hmpf", face: { ears: 0.7, eyes: 0.6 } }),
  call: callsWith((pet, want, since) => { if (since > 0 && since < 0.9) want.paws = [{ leg: nearPaw(pet) + 2, quick: 0.25, to: add(homeOf(pet, nearPaw(pet) + 2), UP, Math.max(0, Math.sin(since * 14)) * 5) }]; }),
  cower: cowersWith({ pose: "sleep" }, ["...", "...", "!"]),
};

export const RAT: Manners = {
  spook: inTurn(
    { for: 0.25, kicks: 95, says: "EEK!", face: { eyes: 1.45, mouth: 0.6 } },
    { for: 1.2, runs: 62, face: { eyes: 1.3, ears: 0.6 } },
    { for: 0.45, pose: "crouch", looks: "there", face: { eyes: 1.4 }, moves: wrinklesNose },
    { for: 0.9, runs: 34, face: { eyes: 1.3, ears: 0.6 } },
    { for: 1.6, pose: "sit", looks: "there", turned: 0.6, face: { eyes: 1.3 }, moves: wrinklesNose },
  ),
  flinch: inTurn({ for: 0.4, kicks: 105, says: "eek", face: { eyes: 1.45 } }),
  startle: inTurn({ for: 0.5, kicks: 150, says: "EEK!", face: { eyes: 1.5, mouth: 0.7 } }, { for: 0.6, backs: 45, pose: "crouch", looks: "there", face: { eyes: 1.4 } }, { for: 0.9, pose: "sit", looks: "there", moves: wrinklesNose }),
  /** It grinds its teeth, and its eyes nearly fall out. There is no greater happiness. */
  purr: strokedWith((want, t) => Object.assign(want, { pose: "loaf", eyes: 0.95 + Math.sin(t * 44) * 0.4, mouth: 0.12 + Math.sin(t * 38) * 0.1, ears: 0.4 })),
  /** Like popcorn. */
  cheer: inTurn(...[95, 125, 80, 135].map((kicks): Beat => ({ for: 0.33, kicks, face: { isHappy: true, eyes: 1.15 }, moves: twists })), { for: 1.1, pose: "sit", looks: "you", turned: 0.95, says: "ee-ee!", face: { isHappy: true }, moves: wrinklesNose }),
  mope: inTurn({ for: 4, pose: "crouch", turned: 0.2, says: "eep.", face: { eyes: 0.5, ears: 0.8, nod: -0.25 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.2) want.nod = 0.15 + Math.sin(since * 24) * 0.1; }),
  cower: cowersWith({ pose: "crouch" }, ["eek", "...", "ee?"]),
};
