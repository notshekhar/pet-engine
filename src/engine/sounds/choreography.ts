/** Which move goes with which song, and which one comes after it. */
import { familyOf } from "../families";
import type { Pet, Want } from "../pet";
import { mix } from "../vectors";
import { OWN_MOVES } from "./familyMoves";
import type { Style } from "./heard";
import { type Move, bangs, bobs, circles, leans, nods, pumps, shakes, steps, sways, swings, twists } from "./moves";

/** What goes with a song, from when it is easy to when it is wild. */
const MOVES: Record<Style, Record<"easy" | "lively" | "wild", readonly Move[]>> = {
  rock: { easy: [nods, swings, steps, leans], lively: [bangs, nods, swings, circles, steps], wild: [bangs, shakes, pumps, bangs, circles] },
  club: { easy: [nods, steps, sways, bobs], lively: [steps, swings, pumps, bobs, leans], wild: [pumps, twists, swings, bobs, shakes] },
  soft: { easy: [sways, nods, circles, leans], lively: [sways, steps, twists, circles, leans], wild: [twists, swings, steps, bobs] },
  plain: { easy: [nods, sways, steps, circles], lively: [swings, steps, twists, bobs, leans], wild: [twists, pumps, swings, shakes, bobs] },
};
/** From these energies on. */
const LIVELY = 0.42;
export const WILD = 0.72;
/** Each of so many moves is one that only its family has. */
const OWN_EVERY = 3;

/** The nth move of a dance. Two that begin with the same one stay together, and are both themselves at the same time. */
export function moveFor(pet: Pet, style: Style, energy: number, nth: number): Move {
  const owns = Math.floor(nth / OWN_EVERY);
  const own = OWN_MOVES[familyOf(pet)];
  if (nth % OWN_EVERY === OWN_EVERY - 1) return own[owns % own.length]!;
  const moves = MOVES[style][energy > WILD ? "wild" : energy > LIVELY ? "lively" : "easy"];
  return moves[(nth - owns) % moves.length]!;
}

/** To a lonely piano they only just move, and to all that a band has they give all they have. */
const SMALL = 0.6;
const LARGE = 1.3;
export function asLoudAs(energy: number, want: Want): void {
  const by = mix(SMALL, LARGE, energy);
  want.nod *= by;
  for (const name of ["dip", "lean", "wiggle", "tilt"] as const) if (want[name] !== undefined) want[name] *= by;
}
