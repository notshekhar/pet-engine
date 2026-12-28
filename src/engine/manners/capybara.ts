/** The capybara: whatever happens, it has seen worse, and it was fine. */
import { callsWith } from "../moods";
import { cowersWith } from "../sounds/acts";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";
import { GRAZER } from "./grazers";

const chews: Moving = (want, t) => { want.mouth = Math.max(0, Math.sin(t * 7)) * 0.16; };

/** Scratched there, its hair stands on end, and it falls over. */
const fallsOver: Moving = (want, t) => {
  Object.assign(want, { pose: "loaf", nod: 0.08 });
  if (t > 1.2) Object.assign(want, { flop: 1, tilt: 0.6 + Math.sin(t * 1.3) * 0.12 });
};

export const CAPYBARA: Manners = {
  /** One ear, one look, and on with it. */
  spook: inTurn(
    { for: 1.5, looks: "there", turned: 0.4, face: { eyes: 1.05, ears: 0.4 }, moves: chews },
    { for: 1.8, pose: "sit", looks: "there", says: "hm.", face: { eyes: 0.6 }, moves: chews },
    { for: 1.4, pose: "sit", looks: "you", face: { eyes: 0.5, tilt: 0.14 } },
  ),
  flinch: inTurn({ for: 0.9, looks: "there", face: { eyes: 1.1, ears: 0.7 } }),
  startle: inTurn({ for: 0.7, looks: "there", says: "puh!", face: { eyes: 1.2, ears: 0.7 } }, { for: 1.6, pose: "sit", looks: "there", face: { eyes: 0.6 }, moves: chews }),
  purr: strokedWith(fallsOver, 0.45),
  cheer: inTurn({ for: 1.4, looks: "you", turned: 0.8, says: "wheep!", face: { isHappy: true, eyes: 0.4, nod: 0.24 }, moves: (want, t) => { want.wiggle = Math.sin(t * 11) * 1.2; } }, { for: 1.4, pose: "sit", looks: "you", face: { isHappy: true, eyes: 0.2 } }),
  mope: inTurn({ for: 1.2, pose: "sit", looks: "you", says: "puh.", face: { eyes: 0.5 } }, { for: 3.6, pose: "loaf", turned: -0.4, face: { eyes: 0.3, nod: -0.16 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.2) Object.assign(want, { mouth: 0.3, nod: 0.26 }); }),
  groom: GRAZER.groom!,
  scratch: GRAZER.scratch!,
  stretch: GRAZER.stretch!,
  hello: GRAZER.hello!,
  lookOut: GRAZER.lookOut!,
  cower: cowersWith({ pose: "sit" }, ["...", "hm", "puh"]),
  /** Closed eyes are enough. */
  coverEyes: keepsOn(4, (want) => Object.assign(want, { pose: "loaf", eyes: 0, ears: 0.6, nod: -0.2, isAfraid: true }), 0.4),
};
