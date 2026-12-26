/** The pig: loud when it is afraid, and flat on its side as soon as somebody scratches it. */
import { callsWith } from "../moods";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";
import { GRAZER } from "./grazers";

/** Once round itself in the mud. */
const wallows: Moving = (want, t) => {
  Object.assign(want, { pose: "loaf", isHappy: true, eyes: 0 });
  if (t > 0.5) Object.assign(want, { flop: 1, wiggle: Math.sin(t * 9) * 2, lean: Math.sin(t * 9 + 1.4) * 1.2, tilt: Math.sin(t * 4.5) * 0.4 });
};
const snuffles: Moving = (want, t) => { want.nod = -0.3 + Math.sin(t * 17) * 0.09; };

export const PIG: Manners = {
  spook: inTurn(
    { for: 0.25, kicks: 90, looks: "there", says: "SQUEEE!", face: { eyes: 1.4, mouth: 0.9 } },
    { for: 1.5, runs: 55, face: { eyes: 1.3, mouth: 0.6 } },
    { for: 0.9, runs: -26, says: "wee!", face: { eyes: 1.3 } },
    { for: 1.6, runs: 60, face: { eyes: 1.3, mouth: 0.6 } },
    { for: 1.3, looks: "you", turned: 0.7, says: "oink?", face: { eyes: 1.2, tilt: 0.3 } },
  ),
  flinch: inTurn({ for: 0.5, kicks: 85, looks: "there", says: "wee!", face: { eyes: 1.4, mouth: 0.7 } }),
  startle: inTurn({ for: 0.6, kicks: 130, says: "SQUEE!", face: { eyes: 1.4, mouth: 0.9 } }, { for: 0.5, backs: 50, looks: "there", face: { eyes: 1.3 } }, { for: 1.1, looks: "there", moves: snuffles }),
  purr: strokedWith((want, t) => {
    want.pose = "loaf";
    if (t > 0.6) Object.assign(want, { flop: 1, tilt: 0.7, wiggle: Math.sin(t * 6) * 0.6 });
  }, 0.45),
  cheer: inTurn({ for: 0.8, runs: 28, face: { isHappy: true } }, { for: 0.8, runs: -28, face: { isHappy: true } }, { for: 0.4, kicks: 100, face: { isHappy: true } }, { for: 1.4, looks: "you", turned: 0.9, says: "oink oink!", face: { isHappy: true, mouth: 0.4 }, moves: (want, t) => { want.wiggle = Math.sin(t * 14) * 1.6; } }),
  mope: inTurn({ for: 1, looks: "you", says: "oink...", face: { eyes: 0.7 } }, { for: 3.4, pose: "sleep", face: { eyes: 0.4 } }),
  call: callsWith((_pet, want, since) => {
    want.pose = "stand";
    if (since > 0 && since < 1.4) want.nod = 0.2 + Math.sin(since * 16) * 0.16;
  }),
  groom: keepsOn(4, wallows, 0.45),
  scratch: GRAZER.scratch!,
  stretch: GRAZER.stretch!,
  hello: GRAZER.hello!,
  lookOut: GRAZER.lookOut!,
  rattle: GRAZER.rattle!,
  cower: GRAZER.cower!,
  /** Its nose goes into the ground, and that will have to do. */
  coverEyes: inTurn({ for: 4, pose: "dig", turned: 0.5, looks: "there", face: { eyes: 0, ears: 1, isAfraid: true }, moves: (want, t) => { want.look = null; want.nod = -0.4; want.lean = Math.sin(t * 58) * 0.3; } }),
};
