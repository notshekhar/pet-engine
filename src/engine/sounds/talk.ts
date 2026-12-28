/** Somebody talks: a film, a call, a video. They watch it, understand not a word, and still have something to say about it. */
import type { Act } from "../actions";
import { YOU, facing, puff } from "../expressions";
import { type Action, type Look, type Pet, type Plan, chance, pickBetween } from "../pet";
import { STEP } from "../skeleton";
import { type Vec, during } from "../vectors";
import { OVER_AFTER } from "./heard";
import { type Family, familyOf } from "../families";

/** Somebody who talks right now. */
export interface Voice {
  at: Vec;
  /** Seconds until it is over, unless more of it is heard. */
  left: number;
}

export function hearVoice(pet: Pet, at: Vec): void {
  pet.voice = { at, left: OVER_AFTER };
}

export function moveVoice(pet: Pet): void {
  if (pet.voice && (pet.voice.left -= STEP) <= 0) pet.voice = null;
}

export const towards = ([x, y, z]: Vec): Look => ({ x, y, z });
const whereFrom = (pet: Pet, { at }: Action): Vec | undefined => pet.voice?.at ?? at;

/** Every so many seconds it looks at you, for so long: are you seeing this? */
const LOOKS_AT_YOU = { every: 7.5, for: 1.3 } as const;

/** Sits in front of it like in front of a television, head to one side, and then to the other. */
const watch: Act = (pet, action, want) => {
  const at = whereFrom(pet, action);
  if (action.t === 0) pet.yawGoal = facing(at ? at[0] - pet.x || 1 : 1, 0.55);
  if (action.t >= (action.next ?? 0)) {
    action.next = action.t + pickBetween(pet, 1.4, 3.6);
    action.tilt = pickBetween(pet, 0.12, 0.45) * ((action.tilt ?? 1) > 0 ? -1 : 1);
  }
  const looksAtYou = action.t % LOOKS_AT_YOU.every > LOOKS_AT_YOU.every - LOOKS_AT_YOU.for;
  Object.assign(want, { pose: "sit", look: looksAtYou || !at ? YOU : towards(at), eyes: 1.12, tilt: action.tilt });
  // It does not stay for the silence after it.
  return !pet.voice || action.t > (action.for ?? 9);
};

const WORDS: Record<Family, readonly string[]> = {
  cat: ["mhm", "mrow?", "no way", "really?"],
  dog: ["woof?", "uh-huh!", "go on!", "right?"],
  bigCat: ["hrrm.", "go on.", "hmph"],
  nibbler: ["hm?", "oh!", "mhm"],
  fox: ["heh", "sure...", "oh?"],
  bear: ["ooh", "hm?", "wow"],
  horse: ["neigh?", "nay!", "pfrr"],
  herd: ["mm-hm", "oh my", "hmmm", "no!"],
  pig: ["oink?", "snrk", "ooh!"],
  elephant: ["noted.", "toot?", "I remember"],
  capybara: ["mm.", "it's fine.", "sure."],
  reptile: ["...", "hm.", "chk?"],
};

/** Has waited for a pause to say something too. */
const reply: Act = (pet, action, want) => {
  const at = whereFrom(pet, action);
  const says = during(action.t, 0.1, 0.25) * (1 - during(action.t, 0.55, 0.75));
  Object.assign(want, { pose: "sit", look: at ? towards(at) : YOU, eyes: 1.15, mouth: says * 0.6, nod: says * 0.18 });
  if (!action.isDone && action.t > 0.15) {
    action.isDone = true;
    const words = WORDS[familyOf(pet)];
    puff(pet, words[Math.floor(chance(pet) * words.length)]!);
  }
  return action.t > 1.1;
};

export const TALKED_TO = { watch, reply };

/** What is on is more interesting than most of what there is to do. */
export const talkIdeas = ({ voice }: Pet): [name: "watch" | "comment", weight: number, plan: () => readonly Plan[]][] => (voice ? [
  ["watch", 14, () => [{ do: "watch", at: voice.at, for: 8 }]],
  ["comment", 7, () => [{ do: "watch", at: voice.at, for: 3 }, { do: "reply", at: voice.at }, { do: "watch", at: voice.at, for: 3 }]],
] : []);
