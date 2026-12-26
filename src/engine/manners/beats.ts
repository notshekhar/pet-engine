/** What manners are made of: a few beats, one after the other. In each it holds itself in one way, and most begin with something. */
import { type Act, isTurned, paceFor } from "../actions";
import { YOU, facing, puff, wayOf } from "../expressions";
import { PACE, type PoseName } from "../gaits";
import { natureOf } from "../nature";
import type { Action, ActionName, Look, Pet, Want } from "../pet";
import { GRAVITY } from "../skeleton";
import { type World, roomOf } from "../surfaces";
import { clamp } from "../vectors";

/** What an animal does its own way. The rest it does like everybody else. */
export type Manners = Partial<Record<ActionName, Act>>;

/** What it does all through a beat, `t` seconds after that began. */
export type Moving = (want: Want, t: number, pet: Pet) => void;

export interface Beat {
  /** In seconds. Running, it is over as soon as it is there. */
  readonly for: number;
  readonly pose?: PoseName;
  readonly says?: string;
  /** How far it is turned to you: 1.57 is face to face, and less than 0 is its back. */
  readonly turned?: number;
  readonly looks?: "you" | "there";
  /** Its whole head and everything it feels with it. */
  readonly face?: Partial<Pick<Want, "eyes" | "ears" | "mouth" | "nod" | "tilt" | "isHappy" | "isAfraid">>;
  /** It throws itself off the floor when the beat begins, in cm a second: in front, and behind. */
  readonly kicks?: number | { readonly front: number; readonly hind: number };
  /** Backwards, in cm a second. */
  readonly backs?: number;
  /** So many cm away from what it is about, or less than 0: towards it. */
  readonly runs?: number;
  readonly pace?: "walk" | "trot" | "run";
  readonly moves?: Moving;
}

/** So far ahead it sees what is not there, in cm. */
const AHEAD = 60;
const isRight = (pet: Pet, { at }: Action): boolean => (at ? at[0] >= pet.x : wayOf(pet) > 0);

/** What it is about: the place a sound came from, or something in front of it that only it sees. */
const thereFor = (pet: Pet, { at, way = 1 }: Action): Look => (at ? { x: at[0], y: at[1], z: at[2] } : { x: pet.x + way * AHEAD, y: pet.floor + 14, z: pet.z + 14 });

function begin(pet: Pet, action: Action, beat: Beat, world: World): void {
  action.next = action.t;
  delete action.x;
  const { kicks = 0, says } = beat;
  const { front, hind } = typeof kicks === "number" ? { front: kicks, hind: kicks } : kicks;
  pet.chest.vy += front;
  pet.hip.vy += hind;
  // Where its head is going to be.
  if (says) puff(pet, says, front ** 2 / (2 * GRAVITY));
  if (beat.runs !== undefined) action.x = clamp(pet.x - action.way! * beat.runs, ...roomOf(pet, world));
  else if (beat.turned !== undefined) pet.yawGoal = facing(beat.looks === "there" ? action.way! : wayOf(pet), beat.turned);
}

/** Runs where it wants to be. True when it is there, or as good as. */
function runTo(pet: Pet, x: number, pace: "walk" | "trot" | "run", want: Want): boolean {
  const far = x - pet.x;
  if (Math.abs(far) < 4) return true;
  pet.yawGoal = facing(far);
  if (isTurned(pet)) want.speed = paceFor(Math.abs(far), PACE[pace] * natureOf(pet).brisk);
  if (Math.abs(pet.vx) > 70) want.pose = "run";
  return false;
}

/** One beat after the other. `at` says what it is about. */
export const inTurn = (...beats: readonly Beat[]): Act => (pet, action, want, world) => {
  if (action.tries === undefined) {
    action.way = isRight(pet, action) ? 1 : -1;
    action.tries = 0;
    begin(pet, action, beats[0]!, world);
  }
  const beat = beats[action.tries]!;
  const t = action.t - action.next!;
  Object.assign(want, { pose: beat.pose ?? "stand" }, beat.face);
  if (beat.looks) want.look = beat.looks === "you" ? YOU : thereFor(pet, action);
  if (beat.backs) want.speed = -beat.backs;
  beat.moves?.(want, t, pet);
  const isThere = action.x !== undefined && runTo(pet, action.x, beat.pace ?? "run", want);
  if (!isThere && t < beat.for) return false;
  action.tries += 1;
  const next = beats[action.tries];
  if (next) begin(pet, action, next, world);
  return !next;
};

const MELTS_EVERY = 1.8;

/** For as long as you stroke it. */
export const strokedWith = (moves: Moving, turned = 0.75): Act => (pet, action, want) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), turned);
  Object.assign(want, { look: YOU, isHappy: true, eyes: 0 });
  moves(want, action.t, pet);
  if (action.t > (action.next ?? 0.3)) {
    action.next = action.t + MELTS_EVERY;
    puff(pet, natureOf(pet).melts);
  }
  return pet.purr < 0.1;
};

/** The same for as long as it was told to. */
export const keepsOn = (seconds: number, moves: Moving, turned?: number): Act => (pet, action, want) => {
  if (action.t === 0 && turned !== undefined) pet.yawGoal = facing(wayOf(pet), turned);
  moves(want, action.t, pet);
  return action.t > (action.for ?? seconds);
};
