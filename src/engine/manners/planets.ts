/** Those from other planets. One puts its neck up at everything, and one its wings. One feels it first, and one is not there. */
import { flicksTongue } from "../planetTricks";
import { callsWith } from "../moods";
import { during } from "../vectors";
import { type Beat, type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";
import { GRAZER } from "./grazers";

const tastes: Moving = (want, t) => { want.mouth = flicksTongue(t); };
/** Up like a periscope, and it does not blink. */
const isUp = (seconds: number, says?: string): Beat => ({ for: seconds, pose: "crane", looks: "there", ...(says && { says }), face: { eyes: 1.35 }, moves: tastes });
/** As long and as flat as it gets. */
const isFlat = (seconds: number): Beat => ({ for: seconds, pose: "sleep", looks: "there", face: { eyes: 1.2 } });

export const THALA_LIZARD: Manners = {
  /** It has to see that. It has seen it. Then it has to go. */
  spook: inTurn(isUp(1.5, "krrk?"), isFlat(0.8), { for: 2, runs: 80, face: { eyes: 1.3 } }, isUp(1.8)),
  flinch: inTurn({ ...isFlat(0.7), backs: 20 }),
  startle: inTurn({ for: 0.3, kicks: 80, says: "KRRK!", face: { eyes: 1.4 } }, isUp(1.7)),
  cower: inTurn(isFlat(3), isUp(1)),
  coverEyes: inTurn({ for: 4, pose: "sleep", face: { eyes: 0, isAfraid: true } }),
  /** The longer you go on, the longer it gets. */
  purr: strokedWith((want, t) => Object.assign(want, { pose: t > 0.8 ? "crane" : "stand", nod: 0.3, tilt: Math.sin(t * 1.5) * 0.24, lean: Math.sin(t * 1.5) * 0.5 }), 0.6),
  cheer: inTurn({ for: 2.6, looks: "you", turned: 0.6, says: "krrk krrk!", face: { isHappy: true }, moves: (want, t) => Object.assign(want, { pose: t % 1.3 < 0.65 ? "crane" : "stand", wiggle: Math.sin(t * 9) }) }),
  mope: inTurn({ for: 1, looks: "you", says: "krk.", face: { eyes: 0.6 } }, { for: 3.6, pose: "sleep", turned: -0.4, face: { eyes: 0.4 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 2) Object.assign(want, { pose: "crane", nod: 0.1 }); }),
  groom: keepsOn(3, (want, t) => Object.assign(want, { mouth: flicksTongue(t), nod: 0.2, tilt: Math.sin(t * 2) * 0.3, eyes: 0.6 }), 0.8),
  scratch: GRAZER.scratch!,
  hello: GRAZER.hello!,
  lookOut: inTurn({ ...isUp(2.4), turned: 0.5 }, { for: 1.4, pose: "crane", looks: "you" }),
};

/** All of them, and it is twice as large. */
const isLarge: Moving = (want, t) => { want.wings = during(t, 0, 0.18) * (1 + Math.sin(t * 26) * 0.05); };
const shivers: Moving = (want, t) => Object.assign(want, { wings: 0.45 + Math.sin(t * 24) * 0.12, wiggle: Math.sin(t * 24) * 0.7 });

export const THALA_GLIDER: Manners = {
  spook: inTurn(
    { for: 1.5, pose: "brace", looks: "there", says: "FWIP!", backs: 14, face: { eyes: 1.4, mouth: 0.5 }, moves: isLarge },
    { for: 1.6, runs: 50, face: { eyes: 1.2 } },
    { for: 1.2, looks: "you", turned: 0.7, says: "wheeo", moves: shivers },
  ),
  flinch: inTurn({ for: 0.7, kicks: 110, looks: "there", face: { eyes: 1.4 }, moves: isLarge }),
  startle: inTurn({ for: 0.8, kicks: 150, says: "FWIP!", face: { eyes: 1.4, mouth: 0.6 }, moves: isLarge }, { for: 1.2, pose: "crouch", looks: "there", face: { eyes: 1.2 } }),
  /** They are good for hiding under, too. */
  cower: inTurn({ for: 3.4, pose: "sleep", face: { eyes: 0.3, isAfraid: true }, moves: (want) => { want.wings = 0.35; } }),
  coverEyes: inTurn({ for: 4, pose: "sleep", face: { eyes: 0, isAfraid: true }, moves: (want) => { want.wings = 0.45; } }),
  purr: strokedWith((want, t, pet) => {
    shivers(want, t, pet);
    Object.assign(want, { pose: "loaf", wings: 0.3 + Math.sin(t * 2) * 0.2, nod: 0.2, tilt: Math.sin(t * 1.7) * 0.22 });
  }),
  cheer: inTurn({ for: 0.5, kicks: 140, looks: "you", face: { isHappy: true }, moves: isLarge }, { for: 1.8, looks: "you", turned: 0.8, says: "wheeoo!", face: { isHappy: true }, moves: shivers }),
  mope: inTurn({ for: 1.2, looks: "you", says: "wheeo.", face: { eyes: 0.6 } }, { for: 3.4, pose: "sleep", turned: -0.4, face: { eyes: 0.4 }, moves: (want) => { want.wings = 0.3; } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.4) Object.assign(want, { wings: Math.max(0, Math.sin(since * 9)) * 0.8, mouth: 0.5, nod: 0.24 }); }),
  scratch: GRAZER.scratch!,
  hello: GRAZER.hello!,
  lookOut: GRAZER.lookOut!,
};

/** All its tendrils out, to find out what that was. */
const feels: Moving = (want, t) => { want.mouth = during(t, 0, 0.5) * (0.8 + Math.sin(t * 5) * 0.15); };

export const OREN_ELDER: Manners = {
  /** It is too old to run. It puts its back between that and itself, and then it goes and feels it. */
  spook: inTurn(
    { for: 1.6, pose: "loaf", looks: "there", says: "hoom?", face: { eyes: 0, isAfraid: true } },
    { for: 2.2, runs: -28, pace: "walk", looks: "there", moves: feels },
    { for: 1.6, pose: "droop", looks: "there", moves: feels },
    { for: 1.2, looks: "you", says: "hm.", face: { tilt: 0.2 } },
  ),
  flinch: inTurn({ for: 0.8, pose: "loaf", face: { eyes: 0 } }),
  startle: inTurn({ for: 1.4, pose: "loaf", says: "HOOM!", face: { eyes: 0, isAfraid: true } }, { for: 1.6, looks: "there", moves: feels }),
  cower: inTurn({ for: 3.4, pose: "loaf", face: { eyes: 0, isAfraid: true } }),
  purr: strokedWith((want, t) => Object.assign(want, { pose: "droop", mouth: 0.35 + Math.sin(t * 1.8) * 0.3, lean: Math.sin(t * 1.2) * 0.8, tilt: Math.sin(t * 1.2) * 0.16 })),
  cheer: inTurn({ for: 2.8, looks: "you", turned: 0.8, says: "hooom!", face: { isHappy: true, eyes: 0 }, moves: (want, t) => Object.assign(want, { mouth: 0.5 + Math.sin(t * 6) * 0.5, lean: Math.sin(t * 3.4) * 1.3, dip: Math.abs(Math.sin(t * 3.4)) * 0.8 }) }),
  mope: inTurn({ for: 1.2, looks: "you", says: "hoom.", face: { eyes: 0.6 } }, { for: 3.6, pose: "loaf", turned: -0.3, face: { eyes: 0.3 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.6) feels(want, since, _pet); }),
  groom: keepsOn(4, (want, t) => Object.assign(want, { pose: "sit", mouth: Math.max(0, Math.sin(t * 3)) * 0.5, nod: -0.2, eyes: 0.4 }), 0.7),
  scratch: GRAZER.scratch!,
  hello: GRAZER.hello!,
  lookOut: GRAZER.lookOut!,
};

/** The box is down on the floor, and what carried it is under it. */
const isDown = (seconds: number, says?: string): Beat => ({ for: seconds, pose: "tuck", ...(says && { says }), face: { eyes: 0, isAfraid: true } });
/** One look at it, from the floor. */
const peeks: Beat = { for: 1.5, pose: "tuck", looks: "there", face: { eyes: 0.6 } };
const scans: Moving = (want, t) => { want.mouth = during(t, 0.1, 0.4); want.nod = Math.sin(t * 2.4) * 0.3; };
const floats: Moving = (want, t) => Object.assign(want, { nod: Math.sin(t * 2.6) * 0.18, tilt: Math.sin(t * 1.7) * 0.3, dip: 0.4 + Math.sin(t * 2.6) * 0.5 });

export const QUIET: Manners = {
  spook: inTurn(isDown(2.4, "mm!"), peeks, { for: 2, looks: "there", turned: 0.3, moves: scans }, { for: 1, looks: "you", says: "mm." }),
  flinch: inTurn(isDown(1.1)),
  startle: inTurn(isDown(1.8, "MM!"), peeks),
  cower: inTurn(isDown(3.2), peeks),
  coverEyes: inTurn(isDown(4), peeks),
  purr: strokedWith(floats, 0.9),
  cheer: inTurn({ for: 2.8, looks: "you", turned: 0.9, says: "mmmm!", face: { isHappy: true, eyes: 0.5 }, moves: (want, t, pet) => { floats(want, t * 2, pet); want.mouth = Math.max(0, Math.sin(t * 8)) * 0.4; } }),
  mope: inTurn({ for: 1.2, looks: "you", says: "mm...", face: { eyes: 0.6 } }, { for: 3.6, pose: "tuck", face: { eyes: 0.35 } }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.6) want.mouth = Math.max(0, Math.sin(since * 10)); }),
  groom: keepsOn(3, floats, 0.8),
  stretch: inTurn({ for: 2.4, looks: "you", moves: floats }),
  scratch: keepsOn(2.4, floats, 0.8),
  hello: inTurn({ for: 2.6, looks: "you", turned: 0.9, moves: floats }),
  lookOut: inTurn({ for: 3, looks: "there", turned: 0.3, moves: scans }),
};
