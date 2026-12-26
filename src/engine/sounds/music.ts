/** The music a pet hears, and its dance to it: on the beat, not just at about the same speed. */
import type { Act } from "../actions";
import { YOU, facing, wayOf } from "../expressions";
import { type Pet, type Plan, chance, pickBetween } from "../pet";
import { STEP } from "../skeleton";
import { type Beat, OVER_AFTER } from "./heard";
import { MOVES, rocks } from "./moves";

export interface Music {
  /** Seconds from one beat to the next. */
  every: number;
  /** How many there have been: 3.5 is half way from the third to the fourth. */
  beats: number;
  /** It has a beat to dance to. */
  isLively: boolean;
  /** Seconds until it is over, unless more of it is heard. */
  left: number;
}

/** Without a beat they rock to and fro as slowly as this, in seconds. */
const ROCKS_EVERY = 1.9;
/** How much of the way to the beat they make up at once, when they are not on it. */
const CATCHES_UP = 0.5;

export function hearMusic(pet: Pet, beat: Beat | null): void {
  const music = (pet.music ??= { every: ROCKS_EVERY, beats: 0, isLively: false, left: 0 });
  Object.assign(music, { every: beat?.every ?? ROCKS_EVERY, isLively: beat !== null, left: OVER_AFTER });
  if (!beat) return;
  const off = 1 - beat.next / beat.every - (music.beats % 1);
  music.beats = Math.max(0, music.beats + (off - Math.round(off)) * CATCHES_UP);
}

export function moveMusic(pet: Pet): void {
  if (!pet.music) return;
  pet.music.beats += STEP / pet.music.every;
  pet.music.left -= STEP;
  if (pet.music.left <= 0) pet.music = null;
}

/** The tune in its head: seconds from one beat to the next. */
const HUMS_EVERY = 0.46;
/** On this beat of eight it has to jump, unless it is told another one. */
const JUMPS_ON = 7;
/** Off the floor with all four, as fast as this in cm a second. */
const HOPS = 78;

/** On all four: on two legs it looks like somebody in a costume. */
const dance: Act = (pet, action, want) => {
  const { music } = pet;
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.95);
  if (music) action.toMusic = true;
  else if (action.toMusic) return true;
  // Everybody has a move of their own, and another one the next time.
  action.way ??= Math.floor(chance(pet) * MOVES.length);
  want.look = YOU;
  want.isHappy = true;
  const beats = music?.beats ?? action.t / HUMS_EVERY;
  const beat = Math.floor(beats);
  const isNew = beat !== action.tries;
  action.tries = beat;
  if (music && !music.isLively) rocks(pet, want, beat, beats - beat);
  else if (beat % 8 === (action.jumpsOn ?? JUMPS_ON)) {
    if (isNew) for (const end of [pet.hip, pet.chest]) end.vy += HOPS;
    want.eyes = 0;
  } else MOVES[action.way]!(pet, want, beat, beats - beat);
  return action.t > (action.for ?? 6);
};

export const MUSICAL = { dance };

/** Now and then they dance while there is music, and not all day long. */
export const musicIdeas = (pet: Pet): [name: "groove", weight: number, plan: () => readonly Plan[]][] =>
  pet.music ? [["groove", pet.music.isLively ? 6 : 3, () => [{ do: "dance", for: pickBetween(pet, 6, 12) }]]] : [];
