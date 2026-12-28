/** What a pet is at one moment: plain data, moved on by ./step.ts. */
import type { PetKind } from "./animals";
import type { LooseName } from "./bodies";
import type { Box } from "./box";
import type { Bubble } from "./bubbles";
import type { Butterfly } from "./butterfly";
import type { Pose, PoseName } from "./gaits";
import type { PastimeName, Prop } from "./pastimes";
import type { Music } from "./sounds/music";
import type { Voice } from "./sounds/talk";
import { STEP } from "./skeleton";
import type { Toy } from "./toys";
import type { Axes } from "./turning";
import type { HangingTail } from "./hangingTail";
import type { Whim } from "./variety";
import { type Vec, mix } from "./vectors";

/** Something that chases a goal softly: where it is and how fast it goes. */
export interface Spring {
  at: number;
  v: number;
}

/** A place on the floor. */
export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Something to look at. `isBeside`: counted from the pet itself, not from the room. */
export interface Look {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly isBeside?: boolean;
}

/** Another pet, for somebody who looks for a place of its own. */
export interface Neighbour {
  readonly x: number;
  readonly floor: number;
}

export interface Leg {
  at: Vec;
  /** Where the foot left the floor for the step it is taking. */
  from: Vec;
  /** `free`: reaching for something. `back`: on its way home from that. */
  mode: "down" | "swing" | "air" | "free" | "back";
}

/** What it wants in this step. Springs and feet do the rest. */
export interface Want {
  speed: number;
  pose: PoseName;
  look: Look | null;
  /** How far the eyes are open: 0 closed, 1 open, more is wide open. */
  eyes: number;
  mouth: number;
  nod: number;
  tilt?: number;
  shake?: number;
  wiggle?: number;
  /** How far the chest is held to its right, and how far it sinks into its knees, in cm. */
  lean?: number;
  dip?: number;
  /** 1: ears flat on its head. */
  ears?: number;
  isHappy?: boolean;
  isAfraid?: boolean;
  isTreading?: boolean;
  /** How far its wings are open, from 0 to 1. In the air it opens them anyway. */
  wings?: number;
  paws?: { readonly leg: number; readonly to: Vec; readonly quick?: number }[];
  /** Goes after this point, front paw first. */
  tow?: Spot;
  /** 1: on its back, belly towards you. A little more: belly up. */
  flop?: number;
  /** Stands with its paw on this point, facing you. */
  settle?: Spot;
}

export type ActionName =
  | "go" | "rest" | "stretch" | "groom" | "knead" | "chaseTail" | "meow" | "jump" | "land" | "purr" | "follow"
  | "play" | "take" | "putDown" | "travel" | "dare" | "work" | "call" | "cheer" | "mope"
  | "lookOut" | "dance" | "scratch" | "sneeze" | "dig" | "rollOver" | "peek" | "stalk" | "hunt" | "holdStill"
  | "spook" | "chatter" | "rub" | "gossip" | "bow" | "sulk" | "yawn" | "playBow" | "wonder" | "sploot" | "shimmy" | "guard" | "refuse" | "scream"
  | "binky" | "thump" | "washFace" | "listen" | "cackle" | "armsUp"
  | "bubbles" | "box" | "hide" | "juggle" | "tumble" | "pushUps" | "hello" | "sniff"
  | "goForIt" | "tug" | "munch" | "beg" | "swat" | "stare" | "drip" | "shakeOff" | "pastime" | "rattle"
  | "graze" | "roar" | "prance" | "trumpet" | "nibble" | "nodOff" | "tuck"
  | "hark" | "cower" | "coverEyes" | "howl" | "watch" | "reply"
  | "strut" | "whirl" | "pogo" | "sing" | "stomp" | "drum" | "statue" | "moonwalk" | "listenIn" | "nodAlong"
  | "waitFor" | "meetUp" | "nuzzle" | "lickFriend" | "holdOut" | "chaseFriend" | "tagAlong" | "tag" | "duck" | "boo" | "startle"
  | "flinch" | "browse" | "chewCud"
  | "crane" | "tasteAir" | "tasteFriend" | "airWings" | "perch" | "knockGround" | "forgetFoot" | "backtrack" | "notHere" | "feelFriend" | "scan" | "scanFriend" | "float";

/** One thing on its plan, with what it has to remember while it does it. */
export interface Action {
  readonly do: ActionName;
  /** Seconds since it began. */
  t: number;
  x?: number;
  readonly pace?: "walk" | "trot" | "run";
  readonly for?: number;
  readonly pose?: PoseName;
  readonly eyes?: number;
  /** The surface to go to. */
  readonly to?: string;
  /** How far over the highest point of the way it jumps, in cm. */
  readonly high?: number;
  /** Which hobby. */
  readonly with?: PastimeName;
  /** How far from the other one's nose it stops, in cm. */
  readonly near?: number;
  /** Where the sound comes from that it is about. */
  readonly at?: Vec;
  /** Which beat of eight it jumps on when it dances. */
  readonly jumpsOn?: number;
  /** It dances to real music, and not to a tune in its head. */
  toMusic?: boolean;
  /** The beat it began with this on. */
  began?: number;
  /** How it was turned before it began to turn round. */
  yaw?: number;
  hasLeft?: boolean;
  isDone?: boolean;
  /** When it does its little thing next: a heart, a word, a z. */
  next?: number;
  glance?: Look;
  glanceAt?: number;
  glancedAt?: number;
  tilt?: number;
  way?: number;
  hitAt?: number;
  landedAt?: number;
  /** How often it has done it: jumped for the butterfly, blown a bubble, rolled over. */
  tries?: number;
}
export type Plan = Omit<Action, "t">;

export interface Hold {
  readonly what: "pet" | "wool";
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  /** Where the pointer is, and where it was a moment ago. */
  to: { x: number; y: number };
  lag: { x: number; y: number };
}

export interface Loose {
  shape: LooseName;
  turned: Axes;
  spin: Vec;
  /** How long it has been lying on something. */
  touched: number;
  t: number;
  kick: Spring;
  /** How far its head and legs are pulled in under its shell, from 0 to 1. */
  tuck: Spring;
  /** How far it has given in to hanging from a hand, from 0 to 1. */
  slack: Spring;
  /** How its head is turned. */
  head: Axes;
  /** After it hit a wall: the seconds until its muscles pull again, and the way off that wall. */
  stun: { left: number; off: Vec };
  /** The step in which the wind last had it (surprises/wind.ts). */
  blownAt: number;
}

/** What it plays with: a ball of wool, or whatever else its family likes (toys.ts). */
export interface Wool {
  /** Null: it has none, and nothing here means anything. */
  readonly is: Toy | null;
  /** How large it is: 1 is what its owner has of its own. */
  scale: number;
  /** Which colour it has. Null: nobody has said. */
  ink: number | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** How fast its skin goes round, along x and towards you, in cm a second: as fast as it moves when it rolls. */
  spin: [number, number];
  /** Where the thread leaves the ball. */
  out: Vec;
  turned: Axes;
  /** How high the surface under it is: its shadow lies there, wherever its pet is. */
  floor: number;
  thread: Vec[];
  threadBefore: Vec[];
  /** Seconds since anything of it moved. */
  still: number;
}

export interface Puff {
  readonly says: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly way: number;
  t: number;
}

/** What a pet knows of the one it is with. */
export interface Mate {
  readonly kind: PetKind;
  readonly x: number;
  readonly vx: number;
  /** From its middle to its nose. */
  readonly reach: number;
  readonly head: Vec;
}

/** Where it wants to be for a surprise, and what it looks at there. */
export interface Goal {
  readonly x: number;
  readonly look: Vec;
}

/** What the app is doing, as far as a pet understands it: it works along when that is busy, and calls you when it needs you. */
export type Mood = "free" | "busy" | "calling";
/** Something ended, well or not. */
export type News = "good" | "bad";

export interface Pet {
  step: number;
  readonly kind: PetKind;
  /** How large it is: 1 is as large as a cat. */
  readonly size: number;
  /** What its numbers are measured in right now: 1 in its own units, `size` in the room's (ownUnits.ts). */
  unit: number;
  /** The next random number comes from this, so a pet with the same seed does the same things. */
  seed: number;
  /** How near to you it walks. */
  lane: number;
  x: number;
  vx: number;
  z: number;
  vz: number;
  /** The height of what is under it. */
  floor: number;
  yaw: number;
  yawGoal: number;
  turn: number;
  readonly hip: { y: number; vy: number };
  readonly chest: { y: number; vy: number };
  readonly pose: Record<keyof Pose, Spring>;
  stride: number;
  readonly starts: number[];
  readonly legs: Leg[];
  readonly head: { yaw: Spring; pitch: Spring; tilt: Spring; height: Spring };
  readonly sway: { front: Spring; hind: Spring };
  readonly tailSide: Spring;
  /** Only of those whose tail hangs. */
  readonly hangingTail: HangingTail | null;
  readonly wag: Spring;
  readonly fluff: Spring;
  /** How far its ears are laid back. */
  readonly ears: Spring;
  flick: { ear: number; at: number };
  readonly eyes: Spring;
  readonly pupil: Spring;
  readonly gaze: { x: Spring; y: Spring };
  readonly mouth: Spring;
  /** How far its wings are open, for those that have some. */
  readonly wings: Spring;
  blinkAt: number;
  purr: number;
  isHappy: boolean;
  inAir: boolean;
  /** For how long it has been coming down with the floor in reach of its legs, in seconds, since it left the floor. */
  settling: number;
  joints: Vec[];
  before: Vec[];
  loose: Loose | null;
  /** What is left between how it landed and how it wants to stand. */
  ease: { t: number; readonly lasts: number; off: Vec[] } | null;
  hold: Hold | null;
  /** Rolled up into a ball. */
  curl: Spring;
  /** Rolled over onto its back. */
  flop: Spring;
  roll: { at: number; v: number; wheel: number; quiet: number; isOpening: boolean };
  spell: { t: number } | null;
  /** Seconds until it comes round. */
  limp: number;
  taps: { readonly legs: readonly number[]; t: number; isDown: boolean }[];
  /** You pull the wool along the floor. */
  carry: { dx: number; dz: number; isCaught: boolean } | null;
  readonly point: { x: number; z: number; wasX: number; still: number; way: number; far: number; hasMoved: boolean; turns: { step: number; far: number }[] };
  wool: Wool;
  /** The wool is in its mouth. */
  hasWool: boolean;
  plan: Action[];
  tired: number;
  /** The last ideas it had, the newest first: it does not do the same thing over and over. */
  recent: readonly string[];
  /** When it last had each idea, in seconds of its life. */
  lastDid: Readonly<Record<string, number>>;
  /** What it is in the mood for (variety.ts). */
  whim: Whim | null;
  /** The hour of your day, from 0 to 23. */
  hour: number;
  /** When its next story begins, and the ones it has told, the newest first (stories.ts). */
  storyAt: number | null;
  told: readonly string[];
  /** How often it has turned back at the edge of something high since it last jumped down (heights.ts). */
  turnedBack: number;
  mood: Mood;
  /** Something happened that it has not reacted to yet. */
  news: News | null;
  hasCalled: boolean;
  puffs: Puff[];
  /** The last word it said, until somebody has taken it from here to make it heard (voice/voices.ts). */
  said: string | null;
  butterfly: Butterfly | null;
  bubbles: Bubble[];
  box: Box | null;
  /** What it has with it for a hobby. */
  prop: Prop | null;
  /** The one it does something with right now. */
  mate: Mate | null;
  /** It sits on somebody's back, or somebody sits on its own (perching.ts). */
  isPerched: boolean;
  /** Where all the others are. */
  others: readonly Neighbour[];
  goal: Goal | null;
  /** What it hears, if that is music. */
  music: Music | null;
  /** And whoever talks. */
  voice: Voice | null;
}

export const still = (at: number): Spring => ({ at, v: 0 });

/** Whatever makes choices. */
export interface Seeded {
  seed: number;
}

/** The next random number. Its seed is part of the state, so a replay makes the same choices. */
export function chance(by: Seeded): number {
  by.seed = (by.seed * 1664525 + 1013904223) % 4294967296;
  return by.seed / 4294967296;
}

export const pickBetween = (by: Seeded, least: number, most: number): number => mix(least, most, chance(by));

export function chase(spring: Spring, goal: number, stiffness: number, looseness = 1): void {
  spring.v += ((goal - spring.at) * stiffness ** 2 - 2 * looseness * stiffness * spring.v) * STEP;
  spring.at += spring.v * STEP;
}
