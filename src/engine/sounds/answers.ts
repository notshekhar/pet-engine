/** What each of them does when it hears something: nobody is surprised in the same way as the one beside it. */
import type { Pet, Plan } from "../pet";
import { chance, pickBetween } from "../pet";
import { natureOf } from "../nature";
import { type World, roomOf } from "../surfaces";
import { type Vec, clamp } from "../vectors";
import type { LASTING, SoundName } from "./heard";
import { type Family, familyOf, temperOf } from "../families";

/** Null: it does not care. */
type Answer = (pet: Pet, at: Vec, world: World) => readonly Plan[] | null;

/** So far they run from something bad, in cm. */
const RUNS_AWAY = 130;

const hark = (at: Vec, seconds: number): Plan => ({ do: "hark", at, for: seconds });
const sleep: readonly Plan[] = [{ do: "yawn" }, { do: "rest", pose: "loaf", for: 2 }, { do: "rest", pose: "sleep", eyes: 0, for: 12 }, { do: "stretch" }];

/** To the side where it does not come from, as far as there is any floor. */
function awayFrom(pet: Pet, [x]: Vec, world: World): number {
  return clamp(pet.x + (pet.x >= x ? 1 : -1) * RUNS_AWAY, ...roomOf(pet, world));
}
/** Under it, but not all of them in the same place. */
const under = (pet: Pet, [x]: Vec, world: World): number => clamp(x + pickBetween(pet, -45, 45), ...roomOf(pet, world));

const byFamily = (answers: Partial<Record<Family, Answer>>, others: Answer): Answer => (pet, at, world) => (answers[familyOf(pet)] ?? others)(pet, at, world);

const looksThere: Answer = (pet, at) => [hark(at, pickBetween(pet, 1.2, 2.4))];
const barks: Answer = (_pet, at) => [hark(at, 0.6), { do: "guard" }];
const hides: Answer = (pet, at, world) => [{ do: "go", x: awayFrom(pet, at, world), pace: "run" }, { do: chance(pet) < 0.5 ? "cower" : "coverEyes", at, for: pickBetween(pet, 3, 5) }, hark(at, 1.4)];

/** It has jumped already. */
const frightened: Answer = (pet, at, world) => {
  const temper = temperOf(pet);
  // Everybody else is scared in a way of their own, and that is enough.
  if (familyOf(pet) !== "cat") return [hark(at, 0.5), { do: "spook", at }, hark(at, 1.4)];
  if (temper === "shy") return hides(pet, at, world);
  if (temper === "plain") return [{ do: "cower", at, for: pickBetween(pet, 1.6, 2.6) }, hark(at, 1.6), { do: "shakeOff" }];
  return [hark(at, 0.5), { do: "spook" }, { do: "groom", for: 2.4 }];
};

const answersCat = byFamily({
  cat: (pet, at) => [hark(at, 1.4), { do: pet.kind === "siamese" ? "gossip" : "meow" }, hark(at, 1.2)],
  dog: (_pet, at) => [hark(at, 1.2), { do: "wonder" }],
}, looksThere);

const answersDog = byFamily({
  dog: barks,
  cat: (pet, at) => (temperOf(pet) === "bold" ? [hark(at, 2.4)] : [hark(at, 0.4), { do: "spook" }]),
  nibbler: (pet, at) => [hark(at, 0.8), { do: pet.kind === "rabbit" ? "thump" : "lookOut" }],
  bear: (_pet, at) => [hark(at, 0.8), { do: "armsUp" }],
}, looksThere);

const answersBird = byFamily({
  cat: (_pet, at) => [hark(at, 1), { do: "chatter" }],
  fox: (_pet, at) => [hark(at, 1), { do: "jump", high: 26 }],
}, looksThere);

const howlsAlong: Answer = (pet, at) => [hark(at, pickBetween(pet, 0.6, 2.2)), { do: "howl" }];
const chases: Answer = (pet, at, world) => {
  const [from, to] = roomOf(pet, world);
  const ends = at[0] > pet.x ? [to, from] : [from, to];
  return [hark(at, 0.5), ...ends.map((x): Plan => ({ do: "go", x, pace: "run" })), { do: "guard" }];
};

/** Somebody whistles for a dog. No cat has ever come for that. */
const comes: Answer = (pet, at, world) => [hark(at, 0.4), { do: "go", x: under(pet, at, world), pace: "run" }, { do: "rest", pose: "sit", for: 2.5 }, { do: "wonder" }];

/** Those that go on, a drop and a pause are for all of them together (joinIn.ts, horror.ts). */
export const ANSWERS: Record<Exclude<SoundName, keyof typeof LASTING | "drop" | "pause">, Answer> = {
  start: (pet, at) => [hark(at, pickBetween(pet, 1.2, 2.4)), ...(familyOf(pet) === "dog" && chance(pet) < 0.5 ? [{ do: "wonder" } as const] : [])],
  fright: frightened,
  storm: (pet, at, world) => (temperOf(pet) === "bold" ? [hark(at, 3)] : hides(pet, at, world)),
  cat: answersCat,
  dog: answersDog,
  bird: answersBird,
  howl: byFamily({ dog: howlsAlong, fox: howlsAlong, nibbler: (_pet, at) => [hark(at, 1), { do: "lookOut" }] }, looksThere),
  laughter: (pet, at) => [hark(at, 0.9), { do: pet.kind === "calico" ? "sulk" : familyOf(pet) === "fox" ? "cackle" : "cheer" }],
  // For whom else?
  applause: (pet, at) => [hark(at, 0.8), ...(pet.kind === "tuxedo" ? [{ do: "bow" } as const] : natureOf(pet).joy)],
  crying: (pet, at, world) => [hark(at, 1.2), { do: "go", x: under(pet, at, world), pace: "trot" }, hark(at, 3.4), { do: "meow" }],
  ring: byFamily({ dog: barks }, (pet, at) => [hark(at, pickBetween(pet, 1.4, 2.2)), { do: "meow" }]),
  food: (pet, at, world) => [hark(at, 0.7), { do: "sniff", x: under(pet, at, world) }, { do: "meow" }],
  car: byFamily({ dog: chases }, looksThere),
  snore: () => sleep,
  whistle: byFamily({ dog: comes }, looksThere),
  // It is catching.
  sneeze: (pet, at) => [hark(at, pickBetween(pet, 0.6, 1.4)), ...(chance(pet) < 0.5 ? [{ do: "sneeze" } as const] : [])],
  water: byFamily({ cat: (pet, at, world) => [hark(at, 1.2), { do: "go", x: awayFrom(pet, at, world), pace: "trot" }, { do: "shakeOff" }] }, (_pet, at) => [hark(at, 1), { do: "shakeOff" }]),
};
