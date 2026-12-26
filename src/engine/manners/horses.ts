/**
 * Horses and zebras. They run first and look later, and never far: then they turn round, all of them, and stare.
 * Whoever strokes one sees its head sink and its lip tremble.
 */
import { callsWith } from "../moods";
import type { Pet } from "../pet";
import { type Beat, type Manners, inTurn, strokedWith } from "./beats";
import { BUCK, GRAZER, pawsGround } from "./grazers";

const bolts = (snorts: string): readonly Beat[] => [
  { for: 0.4, pose: "alert", looks: "there", turned: 0.2, says: "!", kicks: 70, face: { eyes: 1.35, ears: -0.3 } },
  { for: 2.4, runs: 95, face: { eyes: 1.2, ears: 0.8 } },
  { for: 1.7, pose: "alert", looks: "there", turned: 0.35, says: snorts, face: { eyes: 1.3, ears: -0.3 }, moves: (want, t) => { want.nod = t < 0.6 ? Math.sin(t * 21) * 0.22 : 0; } },
  { for: 1, looks: "you", face: { tilt: 0.2 } },
];
const tosses: Beat["moves"] = (want, t) => Object.assign(want, { nod: Math.sin(t * 8) * 0.42, shake: Math.sin(t * 5) * 0.16 });

const horse = (snorts: string, calls: string): Manners => ({
  ...GRAZER,
  spook: inTurn(...bolts(snorts)),
  startle: inTurn({ for: 0.5, pose: "alert", kicks: 110, says: "hff!", looks: "there", face: { eyes: 1.35, ears: 1 } }, { for: 0.7, pose: "brace", backs: 42, looks: "there", face: { eyes: 1.3, ears: 0.8 } }, { for: 1.1, pose: "alert", looks: "there", says: snorts, face: { eyes: 1.2 } }),
  purr: strokedWith((want, t) => Object.assign(want, { pose: "droop", eyes: 0.22, ears: 0.35, nod: Math.sin(t * 1.3) * 0.05, mouth: 0.1 + Math.abs(Math.sin(t * 15)) * 0.12, lean: Math.sin(t * 1.1) * 0.6 })),
  cheer: inTurn(
    BUCK,
    BUCK,
    { for: 1.6, pose: "alert", looks: "you", says: calls, face: { isHappy: true, mouth: 0.4 }, moves: tosses },
  ),
  mope: inTurn({ for: 0.8, looks: "you", says: "hff", moves: (want, t) => { want.shake = Math.sin(t * 18) * 0.25; } }, { for: 3.6, pose: "droop", turned: -0.35, face: { eyes: 0.4, ears: 0.5, nod: -0.35 }, moves: (want, t, pet) => { if (t % 2 > 1.2) pawsGround(pet, want, t); } }),
  call: callsWith((pet: Pet, want, since) => {
    want.pose = "alert";
    if (since > 0 && since < 1.6) pawsGround(pet, want, since);
  }),
  /** Its upper lip rolls up: that smells interesting. */
  stretch: inTurn({ for: 1.9, pose: "alert", turned: 0.4, face: { nod: 0.5, eyes: 0.15, mouth: 0.7, ears: 0.3 }, says: "pfrr" }, { for: 0.8, looks: "you" }),
});

export const HORSE = horse("snrrt!", "neeeigh!");
/** A zebra does not neigh. It barks. */
export const ZEBRA = horse("kwa-ha!", "kwa-ha-ha!");
