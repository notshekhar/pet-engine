/** Cow, sheep, giraffe and strider: each has another idea of what to do about something new. */
import { callsWith } from "../moods";
import { nearPaw } from "../expressions";
import { homeOf } from "../frame";
import { UP, add, during } from "../vectors";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";
import { BUCK, GRAZER, pawsGround } from "./grazers";

const callsOut = callsWith((_pet, want, since) => {
  want.pose = "alert";
  if (since > 0 && since < 1.3) Object.assign(want, { mouth: 0.8, nod: 0.3 });
});
const isMunching: Moving = (want, t) => { want.mouth = Math.max(0, Math.sin(t * 6)) * 0.2; };

/** Backs off a few steps, and then it has to know. */
export const COW: Manners = {
  ...GRAZER,
  spook: inTurn(
    { for: 0.8, pose: "brace", turned: 0.2, looks: "there", backs: 34, kicks: 50, says: "muh?!", face: { eyes: 1.35, ears: 0.5 } },
    { for: 1.7, pose: "alert", looks: "there", face: { eyes: 1.25 }, moves: isMunching },
    { for: 2, runs: -30, pace: "walk", looks: "there", pose: "droop", face: { eyes: 1.15 } },
    { for: 1.5, pose: "droop", looks: "there", says: "sniff", moves: (want, t) => { want.nod = Math.sin(t * 15) * 0.07; } },
    { for: 0.9, looks: "you", face: { tilt: 0.2 }, moves: isMunching },
  ),
  startle: inTurn({ for: 0.6, pose: "brace", kicks: 70, says: "MUH?!", looks: "there", face: { eyes: 1.35, ears: 0.8 } }, { for: 1.5, pose: "alert", looks: "there", face: { eyes: 1.2 }, moves: isMunching }),
  /** Under its chin, please. Its neck gets longer and longer. */
  purr: strokedWith((want, t) => Object.assign(want, { pose: "droop", nod: 0.42 + Math.sin(t * 1.6) * 0.05, ears: 0.6, tilt: Math.sin(t * 1.1) * 0.2, mouth: Math.max(0, Math.sin(t * 5)) * 0.14 })),
  cheer: inTurn(BUCK, BUCK, { for: 1.5, pose: "alert", looks: "you", says: "MOOOO!", face: { mouth: 0.7, nod: 0.35, eyes: 0.3, isHappy: true } }),
  mope: inTurn({ for: 1.2, pose: "droop", says: "muh.", face: { eyes: 0.6, mouth: 0.3, ears: 0.5 } }, { for: 3.4, pose: "loaf", face: { eyes: 0.4, ears: 0.6, nod: -0.2 } }),
  call: callsOut,
};

const stamps: Moving = (want, t, pet) => {
  const leg = nearPaw(pet);
  const up = Math.max(0, Math.sin(t * 7));
  want.paws = [{ leg, quick: up ? 0.16 : 0.45, to: add(homeOf(pet, leg), UP, up * 5) }];
};

/** Runs because it runs. Then it stamps its foot, as if that had been the plan. */
export const SHEEP: Manners = {
  ...GRAZER,
  spook: inTurn(
    { for: 0.25, kicks: 100, looks: "there", says: "BAA!", face: { eyes: 1.35, ears: 0.8, mouth: 0.6 } },
    { for: 2.6, runs: 105, face: { eyes: 1.25, ears: 0.8 } },
    { for: 1.8, pose: "alert", turned: 0.3, looks: "there", face: { eyes: 1.25 }, moves: stamps },
    { for: 1, looks: "you", says: "meh", face: { tilt: 0.24 } },
  ),
  startle: inTurn({ for: 0.45, kicks: 150, says: "BAA?!", face: { eyes: 1.4, ears: 1, mouth: 0.6 } }, { for: 0.6, backs: 50, looks: "there", face: { eyes: 1.3, ears: 0.6 } }, { for: 1.2, pose: "alert", looks: "there", moves: stamps }),
  purr: strokedWith((want, t) => Object.assign(want, { lean: 0.9 + Math.sin(t * 2.2) * 0.9, wiggle: Math.sin(t * 13) * 0.8, nod: -0.12, tilt: 0.24 })),
  /** All four feet at once, as if the floor were hot. */
  cheer: inTurn(...[170, 190, 170].map((kicks) => ({ for: 0.5, kicks, face: { isHappy: true, eyes: 1.1 } })), { for: 1.1, looks: "you", says: "baaa!", face: { mouth: 0.5, isHappy: true } }),
  mope: inTurn({ for: 1.4, looks: "you", says: "meh.", face: { eyes: 0.7, mouth: 0.4 } }, { for: 3, turned: -0.7, pose: "droop", face: { eyes: 0.5, ears: 0.6 } }),
  call: callsOut,
};

/** It has seen it long before you. It says nothing, looks down on it from up there, and leaves. */
export const GIRAFFE: Manners = {
  ...GRAZER,
  spook: inTurn(
    { for: 1.6, pose: "alert", turned: 0.4, looks: "there", face: { eyes: 1.3, ears: -0.4 } },
    { for: 3, runs: 100, face: { eyes: 1.1 } },
    { for: 1.8, pose: "alert", turned: 0.6, looks: "there", says: "hff", face: { eyes: 1.2, ears: -0.4 } },
  ),
  flinch: inTurn({ for: 0.7, pose: "alert", looks: "there", face: { eyes: 1.35, ears: 0.8 }, moves: (want) => { want.lean = -0.8; } }),
  startle: inTurn({ for: 0.8, pose: "alert", says: "?!", backs: 26, looks: "there", face: { eyes: 1.4, ears: 1 } }, { for: 1.3, pose: "alert", looks: "there", face: { eyes: 1.1, ears: -0.4 } }),
  /** All the way down to you. */
  purr: strokedWith((want, t) => Object.assign(want, { pose: "droop", eyes: 0.25, nod: -0.1 + Math.sin(t * 0.9) * 0.06, tilt: Math.sin(t * 0.8) * 0.24, ears: 0.4 }), 1.1),
  /** So much neck, and nothing to do with it all day but this. */
  cheer: keepsSwinging(),
  mope: inTurn({ for: 1, pose: "alert", looks: "you", face: { eyes: 0.8 } }, { for: 3.4, pose: "droop", turned: -0.3, face: { eyes: 0.4, ears: 0.6 } }),
  /** Not a word. But it looks at you, and that from very high up. */
  call: callsWith((pet, want, since) => {
    want.pose = since % 6 < 4 ? "alert" : "droop";
    if (since > 0 && since < 1.4) pawsGround(pet, want, since);
  }),
};

function keepsSwinging(): NonNullable<Manners["cheer"]> {
  const swings: Moving = (want, t) => {
    const side = Math.sin(t * 3.4);
    Object.assign(want, { lean: side * 1.6, tilt: side * 0.34, wiggle: -side * 0.8, nod: 0.1 + during(t, 0, 0.5) * Math.abs(side) * -0.2 });
  };
  return inTurn({ for: 3, pose: "alert", looks: "you", turned: 0.9, says: "hummm", face: { isHappy: true, eyes: 0.4 }, moves: swings });
}

/** Its whole face goes to where the sound was, slowly, like a dish. */
const turnsDish: Moving = (want, t) => Object.assign(want, { tilt: Math.sin(t * 1.3) * 0.34, nod: Math.sin(t * 0.9) * 0.16 });

/** It cannot see what it was. It listens until it knows, and then it is no longer worried. */
export const STRIDER: Manners = {
  ...GRAZER,
  spook: inTurn(
    { for: 0.7, pose: "brace", looks: "there", says: "oom?", backs: 30 },
    { for: 2.4, pose: "alert", looks: "there", moves: turnsDish },
    { for: 2.6, runs: 70, pace: "walk" },
  ),
  flinch: inTurn({ for: 0.8, pose: "alert", looks: "there", backs: 20, moves: turnsDish }),
  startle: inTurn({ for: 0.6, pose: "brace", says: "OOM!", backs: 40, looks: "there" }, { for: 1.6, pose: "alert", looks: "there", moves: turnsDish }),
  purr: strokedWith((want, t, pet) => { want.pose = "droop"; turnsDish(want, t * 0.8, pet); }, 0.8),
  cheer: inTurn({ for: 3, pose: "alert", looks: "you", turned: 0.7, says: "hooom!", moves: (want, t) => { Object.assign(want, { mouth: 0.6 + Math.sin(t * 5) * 0.3, lean: Math.sin(t * 2.6) * 1.2, tilt: Math.sin(t * 2.6) * 0.3 }); } }),
  mope: inTurn({ for: 1.2, pose: "alert", looks: "you", says: "oom." }, { for: 3.4, pose: "droop", turned: -0.3 }),
  groom: keepsOn(3.6, (want, t) => Object.assign(want, { pose: "droop", shake: Math.sin(t * 9) * 0.2 }), 0.4),
  call: callsOut,
};
