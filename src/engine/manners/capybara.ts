/** The capybara: it takes note. Somebody barks once so that the others know, and then everything is as it was. */
import { callsWith } from "../moods";
import { cowersWith } from "../sounds/acts";
import { type Manners, type Moving, inTurn, keepsOn, strokedWith } from "./beats";

const chews: Moving = (want, t) => { want.mouth = Math.max(0, Math.sin(t * 7)) * 0.16; };
/** Its ears flick, and that is all of it that moves. */
const flicksEars: Moving = (want, t) => { want.ears = t % 0.9 < 0.16 ? 0.7 : 0; };

export const CAPYBARA: Manners = {
  spook: inTurn(
    { for: 1.1, pose: "alert", looks: "there", face: { eyes: 1.25 } },
    { for: 0.7, pose: "alert", looks: "there", says: "wuf!", kicks: { front: 40, hind: 0 }, face: { eyes: 1.2, mouth: 0.5 } },
    { for: 1.6, runs: 34, pace: "walk", face: { eyes: 1 } },
    { for: 1.8, pose: "sit", looks: "you", turned: 0.7, face: { eyes: 0.6 }, moves: chews },
  ),
  flinch: inTurn({ for: 0.9, looks: "there", face: { eyes: 1.2 }, moves: flicksEars }),
  startle: inTurn({ for: 0.5, kicks: 55, looks: "there", says: "wuf?", face: { eyes: 1.3 } }, { for: 1.4, pose: "sit", looks: "there", face: { eyes: 0.8 }, moves: chews }),
  /** It sinks down, its nose goes up, and it is not there any more. */
  purr: strokedWith((want, t) => Object.assign(want, { pose: "loaf", nod: 0.3 + Math.sin(t * 1.3) * 0.04, tilt: Math.sin(t * 0.9) * 0.16, ears: 0.5 }), 0.7),
  cheer: inTurn({ for: 2.6, pose: "sit", looks: "you", turned: 0.9, says: "wheek!", face: { isHappy: true, eyes: 0 }, moves: (want, t) => { want.wiggle = Math.sin(t * 9) * 1.2; want.nod = 0.12 + Math.sin(t * 4.5) * 0.06; } }),
  mope: inTurn({ for: 1, looks: "you", says: "hff", face: { eyes: 0.6 } }, { for: 3.2, pose: "loaf", face: { eyes: 0.35, nod: -0.12 }, moves: chews }),
  call: callsWith((_pet, want, since) => { if (since > 0 && since < 1.2) want.nod = 0.2 + Math.sin(since * 14) * 0.06; }),
  scratch: keepsOn(3, (want, t, pet) => { want.pose = "sit"; want.eyes = 0.5; flicksEars(want, t, pet); chews(want, t, pet); }, 0.5),
  cower: cowersWith({ pose: "loaf" }, ["...", "hff", "..."]),
};
