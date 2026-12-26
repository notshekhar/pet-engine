/** What a pet does about a sound. `action.at` is where it comes from. */
import type { Act } from "../actions";
import { bodyOf } from "../animals";
import { YOU, facing, nearPaw, puff, wayOf } from "../expressions";
import { sideOf } from "../frame";
import { headFrame } from "../headFrame";
import { type Action, type Look, type Pet, type Want, chance } from "../pet";
import { HEAD, LEG } from "../skeleton";
import { UP, add, during } from "../vectors";

const towards = ({ at }: Action): Look => (at ? { x: at[0], y: at[1], z: at[2] } : YOU);
const faceIt = (pet: Pet, { at }: Action, turned: number): void => { pet.yawGoal = facing(at ? at[0] - pet.x || 1 : wayOf(pet), turned); };

/** What was that? It stands quite still, and turns its head until it knows where it comes from. */
const hark: Act = (pet, action, want) => {
  if (action.t === 0) faceIt(pet, action, 0.5);
  want.look = towards(action);
  want.eyes = 1.25;
  want.tilt = [0, 0.42, -0.42, 0.3][Math.min(3, Math.floor(action.t / 0.7))]!;
  return action.t > (action.for ?? 2);
};

const WHIMPERS: readonly string[] = ["eep!", "...", "nope", "mama?"];
/** Seconds between two of them. */
const WHIMPERS_EVERY = 3.1;

function whimper(pet: Pet, action: Action, words: readonly string[]): void {
  action.next ??= 0.5 + chance(pet) * WHIMPERS_EVERY;
  if (action.t < action.next) return;
  action.next += WHIMPERS_EVERY;
  puff(pet, words[Math.floor(chance(pet) * words.length)]!);
}

/** All of it shakes, in bursts: nobody can shiver without a pause. */
function shiver({ t }: Action, want: Want): void {
  const hard = 0.45 + 0.55 * Math.sin(t * 1.7) ** 2;
  want.lean = Math.sin(t * 52) * 0.42 * hard;
  want.shake = Math.sin(t * 52 + 1) * 0.05 * hard;
}

/** Flat on the floor, ears back, and its eyes go from there to you and back. */
export const cowersWith = (holdsItself: Partial<Want>, words = WHIMPERS): Act => (pet, action, want) => {
  if (action.t === 0) faceIt(pet, action, 0.6);
  Object.assign(want, { pose: "loaf", isAfraid: true, ears: 1, eyes: 1.35, nod: -0.12, look: action.t % 3.4 > 2.4 ? YOU : towards(action) }, holdsItself);
  shiver(action, want);
  whimper(pet, action, words);
  return action.t > (action.for ?? 4);
};
const cower = cowersWith({});

/** Every so many seconds it has to know, and one paw goes down for a moment. */
const PEEKS = { every: 2.7, from: 1.8 } as const;

/** Both paws over its eyes. What it does not see is not there. */
const coverEyes: Act = (pet, action, want) => {
  if (action.t === 0) faceIt(pet, action, 1.05);
  const isPeeking = action.t % PEEKS.every > PEEKS.from;
  Object.assign(want, { pose: "sit", isAfraid: true, ears: 1, nod: -0.22, eyes: isPeeking ? 1.3 : 0, look: isPeeking ? towards(action) : null });
  shiver(action, want);
  if (action.t > 0.35) want.paws = [0, 1].map((leg) => ({ leg, quick: 0.07, to: overEye(pet, leg, isPeeking && leg === nearPaw(pet)) }));
  whimper(pet, action, WHIMPERS);
  return action.t > (action.for ?? 5);
};

function overEye(pet: Pet, leg: number, isDown: boolean): ReturnType<typeof add> {
  const { ahead, up } = headFrame(pet);
  const eye = add(add(add(pet.joints[HEAD]!, ahead, 6.6), up, isDown ? -4.6 : 0.4), sideOf(pet), LEG[leg]!.side * (isDown ? 3.4 : 2.5));
  return add(eye, UP, -bodyOf(pet).paw);
}

/** Nose up, and as long as its breath lasts. Then once more. */
const HOWL = { lasts: 2, pause: 0.7 } as const;

const howl: Act = (pet, action, want) => {
  if (action.t === 0) pet.yawGoal = facing(wayOf(pet), 0.45);
  want.pose = "sit";
  const round = HOWL.lasts + HOWL.pause;
  const t = action.t % round;
  const loud = during(t, 0.2, 0.5) * (1 - during(t, HOWL.lasts - 0.3, HOWL.lasts));
  Object.assign(want, { nod: loud * 0.85, mouth: loud * (0.55 + Math.sin(t * 9) * 0.08), eyes: 1 - loud, ears: loud * 0.6 });
  if (action.t > (action.next ?? 0.3)) {
    action.next = (action.next ?? 0.3) + round;
    puff(pet, "awooooo");
  }
  return action.t > round * 2;
};

export const HEARD = { hark, cower, coverEyes, howl };
