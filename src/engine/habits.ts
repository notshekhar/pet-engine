/** What a nature is made of: ideas an animal likes, and habits that are its own or its family's. */
import type { PastimeName } from "./pastimes";
import type { Plan } from "./pet";

/** Everything a pet may think of doing when nobody tells it anything (ideas.ts). */
export type IdeaName =
  | "walk" | "trot" | "run" | "jump" | "hops" | "zoomies" | "sniff" | "tumble" | "peek"
  | "rollOver" | "hunt" | "bubbles" | "box" | "pushUps" | "hello" | "dance" | "lookOut" | "dig" | "scratch" | "sneeze" | "groom" | "knead" | "chaseTail" | "stretch" | "meow"
  | "look" | "sit" | "loaf" | "sleep"
  | "goHome" | "travel" | "fetch" | "stalk" | "play" | "juggle" | "visitWool" | "bringBall" | "work" | "rattle" | "groove" | "strut" | "whirl" | "pogo" | "sing" | "stomp" | "drum" | "statue" | "moonwalk" | "listenIn" | "watch" | "comment"
  | PastimeName;

/** Something that belongs to this animal, or to all of its family. */
export interface Habit {
  readonly name: string;
  readonly weight: number;
  /** It goes somewhere with this one, so a pet that follows you leaves it out. */
  readonly roams?: boolean;
  /** `x` is where it is, and `way` the way it looks: 1 is right. */
  readonly plan: (at: { readonly x: number; readonly way: 1 | -1 }) => readonly Plan[];
}

export interface Nature {
  /** For whoever picks an animal in the settings. */
  readonly about: string;
  /** How fast it goes about things: 1 is a plain cat. */
  readonly brisk: number;
  /** How much more, or less, it likes an idea than others do. */
  readonly likes: Partial<Record<IdeaName, number>>;
  readonly habits: readonly Habit[];
  /** What it says when you stroke it. */
  readonly melts: string;
  /** What it does about good news. */
  readonly joy: readonly Plan[];
  /** Its legs run while it dreams. */
  readonly runsInDreams?: boolean;
}

export const spook: Habit = { name: "spook", weight: 1.6, roams: true, plan: () => [{ do: "spook" }, { do: "groom", for: 2.6 }] };
export const chatter: Habit = { name: "chatter", weight: 1.6, plan: () => [{ do: "chatter" }] };
export const rub: Habit = { name: "rub", weight: 2, plan: () => [{ do: "rub" }] };
export const yawn: Habit = { name: "yawn", weight: 1.2, plan: () => [{ do: "yawn" }] };
export const playBow: Habit = { name: "playBow", weight: 3.5, plan: () => [{ do: "playBow" }] };
export const wonder: Habit = { name: "wonder", weight: 2.4, plan: () => [{ do: "wonder" }] };
export const washFace: Habit = { name: "washFace", weight: 4, plan: () => [{ do: "washFace" }] };

/** Said louder, or done more, by one of the family. */
export const more = (habit: Habit, times: number): Habit => ({ ...habit, weight: habit.weight * times });

export const JUMPS_FOR_JOY: readonly Plan[] = [{ do: "jump", high: 20 }, { do: "cheer" }];

export const CAT: Pick<Nature, "brisk" | "melts" | "joy"> = { brisk: 1, melts: "prrr", joy: JUMPS_FOR_JOY };
/** What all dogs like. */
export const DOG_LIKES: Nature["likes"] = { fetch: 2.5, sniff: 2.4, dig: 1.6, loaf: 0.3 };
export const DOG: Pick<Nature, "brisk" | "melts" | "joy" | "runsInDreams"> = { brisk: 1.15, melts: "hehe", joy: [{ do: "chaseTail" }, { do: "playBow" }], runsInDreams: true };
