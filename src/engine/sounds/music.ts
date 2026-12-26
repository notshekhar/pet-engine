/** The music a pet hears: where in the beat it is, and how much there is in the song right now. */
import type { Pet } from "../pet";
import { STEP } from "../skeleton";
import { mix } from "../vectors";
import { type Beat, OVER_AFTER, type Style, type Tune } from "./heard";

export interface Music {
  /** Seconds from one beat to the next. */
  every: number;
  /** How many there have been: 3.5 is half way from the third to the fourth. */
  beats: number;
  /** It is music to dance to. */
  isLively: boolean;
  energy: number;
  style: Style;
  /** Seconds until it is over, unless more of it is heard. */
  left: number;
}

/** What there is to hear of it, once a second. */
export interface Played extends Tune {
  readonly beat: Beat | null;
  readonly isLively: boolean;
}

/** Without a beat they rock to and fro as slowly as this, in seconds. */
const ROCKS_EVERY = 1.9;
/** And when it is lively, but they cannot make out the beat, they go by one of their own: the more energy, the faster. */
const OWN_BEAT = { slow: 0.6, fast: 0.4 } as const;
/** How much of the way to the beat they make up at once, when they are not on it. */
const CATCHES_UP = 0.5;
/** And how much of the way to what the song is like now. */
const FEELS = 0.5;

export function hearMusic(pet: Pet, { beat, energy, style, isLively }: Played): void {
  const music = (pet.music ??= { every: ROCKS_EVERY, beats: 0, isLively, energy, style, left: 0 });
  const every = beat?.every ?? (isLively ? mix(OWN_BEAT.slow, OWN_BEAT.fast, energy) : ROCKS_EVERY);
  Object.assign(music, { every, isLively, style, energy: mix(music.energy, energy, FEELS), left: OVER_AFTER });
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
