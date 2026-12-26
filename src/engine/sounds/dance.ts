/** Dancing on the spot: on the beat, and with as much in it as there is in the song right now. */
import type { Act } from "../actions";
import { doesEver } from "../doings";
import { YOU, facing, wayOf } from "../expressions";
import { type Action, type Pet, type Want, chance } from "../pet";
import type { World } from "../surfaces";
import { mix } from "../vectors";
import { WILD, asLoudAs, moveFor } from "./choreography";
import { SOME_TUNE, type Tune } from "./heard";
import { pulse, rocks, sideOn } from "./moves";
import { towards } from "./talk";

/** Where in the song it is. */
export interface Now extends Tune {
  readonly beat: number;
  /** How much of the way to the next beat is over. */
  readonly part: number;
  /** Beats since it began with this. */
  readonly count: number;
  /** The beat is this very moment. */
  readonly isNew: boolean;
  readonly isLively: boolean;
}

function nowAt(action: Action, beats: number, { energy, style }: Tune, isLively: boolean): Now {
  const beat = Math.floor(beats);
  const isNew = beat !== action.tries;
  action.tries = beat;
  action.began ??= beat;
  return { beat, part: beats - beat, count: beat - action.began, isNew, energy, style, isLively };
}

type Plays = (pet: Pet, want: Want, now: Now, action: Action, world: World) => boolean | void;

/** Something that is only done to music: for so many seconds, until `plays` says that it is done, or until the music is over. */
export const toMusic = (seconds: number, plays: Plays): Act => (pet, action, want, world) => {
  const { music } = pet;
  if (!music) return true;
  const isDone = plays(pet, want, nowAt(action, music.beats, music, music.isLively), action, world);
  asLoudAs(music.energy, want);
  return isDone === true || action.t > (action.for ?? seconds);
};

/** The tune in its head: seconds from one beat to the next. */
const HUMS_EVERY = 0.46;
/** So many ways there are to begin, for whoever picks one (choreography.ts). */
export const WAYS = 8;
/** After so many beats it goes on with the next move. */
const NEW_MOVE_EVERY = 8;
/** On this beat of eight it has to jump, unless it is told another one. */
const JUMPS_ON = 7;
/** With less energy than this nobody jumps. When it is wild they do so twice as often. */
const JUMPS_FROM = 0.3;
/** Off the floor with all four, in cm a second: to a soft song, and to a loud one. */
const HOPS = { soft: 58, loud: 100 } as const;

export function hop(pet: Pet, energy: number): void {
  if (pet.inAir) return;
  for (const end of [pet.hip, pet.chest]) end.vy += mix(HOPS.soft, HOPS.loud, energy);
}

function isJumpBeat(beat: number, energy: number, on = JUMPS_ON): boolean {
  if (energy < JUMPS_FROM) return false;
  return energy > WILD ? beat % 4 === on % 4 : beat % 8 === on;
}

/** One move after the other, and now and then a hop. `way`: which one it begins with. */
function moveAlong(pet: Pet, want: Want, { beat, part, isNew, energy, style, isLively }: Now, way: number, jumpsOn?: number): void {
  if (!isLively) return rocks(pet, want, beat, part);
  // What is too heavy to jump for joy does not do it to music either.
  if (!doesEver(pet, "pogo") || !isJumpBeat(beat, energy, jumpsOn)) return moveFor(pet, style, energy, way + Math.floor(beat / NEW_MOVE_EVERY))(pet, want, beat, part);
  if (isNew) hop(pet, energy);
  want.eyes = 0;
}

/** On all four: on two legs it looks like somebody in a costume. */
const dance: Act = (pet, action, want) => {
  const { music } = pet;
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.95);
  if (music) action.toMusic = true;
  else if (action.toMusic) return true;
  // Everybody has a move of their own, and another one the next time.
  action.way ??= Math.floor(chance(pet) * WAYS);
  Object.assign(want, { look: YOU, isHappy: true });
  const now = nowAt(action, music?.beats ?? action.t / HUMS_EVERY, music ?? SOME_TUNE, music?.isLively ?? true);
  moveAlong(pet, want, now, action.way, action.jumpsOn);
  asLoudAs(now.energy, want);
  return action.t > (action.for ?? 6);
};

/** Of so many beats it dances the first ones, and then it does not move an ear. */
const STATUE = { round: 8, dances: 5 } as const;

/** The music goes on, and it does not. Then it does, as if nothing had been. */
const statue = toMusic(11, (pet, want, now, action) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.95);
  action.way ??= Math.floor(chance(pet) * WAYS);
  want.look = YOU;
  if (now.beat % STATUE.round < STATUE.dances) {
    want.isHappy = true;
    return void moveFor(pet, now.style, now.energy, action.way + Math.floor(now.beat / STATUE.round))(pet, want, now.beat, now.part);
  }
  const isOdd = Math.floor(now.beat / STATUE.round) % 2 === 1;
  Object.assign(want, { pose: isOdd ? "alert" : "crouch", tilt: isOdd ? 0.45 : -0.3, eyes: 1.35 });
});

/** Somebody else is on. It sits, looks at them, and only its head goes along. */
const nodAlong = toMusic(4, (pet, want, { beat, part }, { t, at }) => {
  if (t === 0) pet.yawGoal = facing(at ? at[0] - pet.x || 1 : wayOf(pet), 0.6);
  Object.assign(want, { pose: "sit", look: at ? towards(at) : YOU, nod: -pulse(part) * 0.18, tilt: sideOn(Math.floor(beat / 2)) * 0.14, eyes: 1.1 });
});

export const DANCES = { dance, statue, nodAlong };
