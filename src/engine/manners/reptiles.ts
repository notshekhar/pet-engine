/** Tortoise and gecko: one goes in when something happens, and the other goes away. */
import { callsWith } from "../moods";
import { type Beat, type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";
import { GRAZER } from "./grazers";

/** Nobody at home. */
const isIn = (seconds: number, says?: string): Beat => ({ for: seconds, pose: "tuck", ...(says && { says }), face: { eyes: 0, isAfraid: true }, moves: (want) => { want.look = null; } });
/** First one eye, and then the rest. */
const looksOut: Beat = { for: 1.7, pose: "tuck", looks: "there", face: { eyes: 1.1 }, moves: (want, t) => { if (t > 1) want.pose = "loaf"; } };

/** What it cannot reach it turns its neck to. */
const stretchesNeck: Moving = (want, t) => Object.assign(want, { nod: 0.3 + Math.sin(t * 1.4) * 0.06, tilt: Math.sin(t * 0.9) * 0.24, eyes: 0.25 });

export const TORTOISE: Manners = {
  spook: inTurn(isIn(2.6, "hff!"), looksOut, { for: 1.2, pose: "loaf", looks: "you", face: { eyes: 0.8 } }),
  flinch: inTurn(isIn(1)),
  startle: inTurn(isIn(1.8, "hff!"), looksOut),
  cower: inTurn(isIn(3), looksOut),
  coverEyes: inTurn(isIn(4), looksOut),
  purr: strokedWith(stretchesNeck, 0.5),
  cheer: inTurn({ for: 2.6, looks: "you", turned: 0.7, says: "hmmh!", face: { isHappy: true, eyes: 0.6 }, moves: (want, t) => { want.nod = 0.1 + Math.sin(t * 4) * 0.2; } }),
  mope: inTurn({ for: 1.2, looks: "you", says: "hff.", face: { eyes: 0.5 } }, { for: 3.4, pose: "tuck", face: { eyes: 0.5 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.4) stretchesNeck(want, since, _pet); }),
  groom: keepsOn(4, (want, t) => Object.assign(want, { pose: "loaf", eyes: 0.3, nod: -0.3 + Math.sin(t * 3) * 0.05, mouth: Math.max(0, Math.sin(t * 5)) * 0.2 }), 0.5),
  scratch: GRAZER.scratch!,
  stretch: inTurn({ for: 2.4, looks: "you", moves: stretchesNeck }),
  hello: GRAZER.hello!,
  lookOut: GRAZER.lookOut!,
};

/** The tongue goes round to the eye that is dry, and that one closes for it. */
const licksEye: Moving = (want, t) => {
  const licks = Math.max(0, Math.sin(t * 6));
  Object.assign(want, { mouth: licks * 0.7, tilt: Math.floor(t / 1.05) % 2 ? -0.34 : 0.34, eyes: licks > 0.4 ? 0 : 1, nod: 0.12 });
};
const freezes = (seconds: number): Beat => ({ for: seconds, pose: "crouch", looks: "there", face: { eyes: 1.4 } });

export const GECKO: Manners = {
  /** Not there. And then really not there. */
  spook: inTurn(freezes(1.1), { for: 1.6, runs: 85, says: "chk!", face: { eyes: 1.3 } }, freezes(1.3), { for: 1, looks: "you", face: { tilt: 0.3 } }),
  flinch: inTurn({ for: 0.5, pose: "crouch", backs: 40, looks: "there", face: { eyes: 1.4 } }),
  startle: inTurn({ for: 0.3, kicks: 80, says: "CHIK!", face: { eyes: 1.4, mouth: 0.6 } }, { for: 0.8, runs: 45, face: { eyes: 1.3 } }, freezes(1)),
  cower: inTurn(freezes(3.4)),
  coverEyes: inTurn({ for: 4, pose: "sleep", looks: "there", face: { eyes: 0, isAfraid: true }, moves: (want) => { want.look = null; } }),
  purr: strokedWith((want, t) => Object.assign(want, { pose: "loaf", eyes: 0, nod: 0.24, tilt: Math.sin(t * 1.6) * 0.2, wiggle: Math.sin(t * 5) * 0.6 }), 0.6),
  cheer: inTurn({ for: 1.8, looks: "you", turned: 0.7, says: "chik chik!", face: { isHappy: true }, moves: (want, t) => Object.assign(want, { nod: Math.sin(t * 13) * 0.24, wiggle: Math.sin(t * 9) * 1.6 }) }),
  mope: inTurn({ for: 1, looks: "you", says: "chk.", face: { eyes: 0.6 } }, { for: 3.6, pose: "sleep", turned: -0.4, face: { eyes: 0.4 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1) Object.assign(want, { mouth: 0.5, nod: 0.2 + Math.sin(since * 16) * 0.1 }); }),
  groom: keepsOn(3, licksEye, 0.85),
  scratch: GRAZER.scratch!,
  hello: GRAZER.hello!,
  lookOut: GRAZER.lookOut!,
};
