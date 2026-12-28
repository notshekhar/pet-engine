/** What the animals of zoo.ts are like (nature.ts). */
import { CAT, DOG, DOG_LIKES, type Habit, JUMPS_FOR_JOY, type Nature, chatter, more, playBow, washFace, yawn } from "./habits";
import type { Plan } from "./pet";
import type { ZooKind } from "./zoo";

const graze: Habit = { name: "graze", weight: 5, roams: true, plan: ({ x, way }) => [{ do: "graze", for: 3.4 }, { do: "go", x: x + way * 16 }, { do: "graze", for: 2.6 }] };
const roar: Habit = { name: "roar", weight: 5, plan: () => [{ do: "roar" }] };
const buck: Habit = { name: "buck", weight: 3, plan: () => [{ do: "cheer" }] };
const nibble: Habit = { name: "nibble", weight: 6, plan: () => [{ do: "nibble", for: 5 }] };

/** They run, and eat what grows. What else they do is in doings.ts. */
const HERD_LIKES: Nature["likes"] = { walk: 1.4, run: 1.4, sniff: 1.6, scratch: 0.4 };
const HERD: Pick<Nature, "brisk" | "melts" | "joy"> = { brisk: 1.1, melts: "pfrrr", joy: [{ do: "cheer" }] };
const gallops: readonly Plan[] = [{ do: "prance" }, { do: "cheer" }];

export const ZOO_NATURES: Record<ZooKind, Nature> = {
  lion: {
    ...CAT, brisk: 0.85, melts: "rrrrr", about: "The king. Sleeps most of the day, roars once, and everybody knows.",
    likes: { loaf: 3, sleep: 3, sunbathe: 3, groom: 1.4, stalk: 1.6, run: 0.6, box: 1.6, dance: 0.6 },
    habits: [more(roar, 1.5), more(yawn, 4)],
    joy: [{ do: "roar" }, { do: "cheer" }],
  },
  tiger: {
    ...CAT, brisk: 1.05, melts: "chuff", about: "Creeps up on everything. Not at all afraid of water, and still a very large cat.",
    likes: { stalk: 3.4, hunt: 2.4, peek: 1.8, box: 2.4, fishing: 3, groom: 1.4 },
    habits: [roar, chatter, more(yawn, 2)],
    joy: [{ do: "roar" }, { do: "jump", high: 20 }],
  },
  panther: {
    ...CAT, brisk: 1.15, melts: "rrrr", about: "A shadow with two eyes. You see it when it wants you to.",
    likes: { stalk: 4, hunt: 2.6, peek: 3, lookOut: 1.6, jump: 2, dance: 0.4 },
    habits: [more(roar, 0.7), more(chatter, 1.4), more(yawn, 2)],
    joy: [{ do: "jump", high: 28 }, { do: "roar" }],
  },
  wolf: {
    ...DOG, brisk: 1.15, melts: "wuff", about: "Sings to the moon, with or without a moon. Best with a pack.",
    likes: { ...DOG_LIKES, trot: 2.4, run: 1.6, campfire: 3 },
    habits: [{ name: "howl", weight: 7, plan: () => [{ do: "howl" }] }, more(playBow, 0.6), more(yawn, 1.4)],
    joy: [{ do: "howl" }, { do: "playBow" }],
  },
  giraffe: {
    ...HERD, brisk: 0.85, melts: "hummm", about: "Sees everything first and says nothing about it. Getting down to the grass takes a while.",
    likes: { ...HERD_LIKES, look: 2, lookOut: 3, telescope: 3 },
    habits: [more(graze, 0.5), { name: "browse", weight: 7, plan: () => [{ do: "browse" }] }],
  },
  zebra: {
    ...HERD, brisk: 1.25, about: "Black with white stripes, or the other way round. Kicks up its heels and runs.",
    likes: { ...HERD_LIKES, trot: 1.8, run: 2.6, zoomies: 2.6, hops: 1.6 },
    habits: [graze, buck, { name: "prance", weight: 3, plan: () => [{ do: "prance" }] }],
    joy: gallops,
  },
  horse: {
    ...HERD, brisk: 1.3, about: "Up on its hind legs, mane in the wind, and then very interested in some grass.",
    likes: { ...HERD_LIKES, trot: 2.6, run: 2.4, jump: 2.4, zoomies: 1.8 },
    habits: [graze, buck, { name: "prance", weight: 6, plan: () => [{ do: "prance" }] }],
    joy: gallops,
  },
  elephant: {
    ...HERD, brisk: 0.7, melts: "prrrt", about: "Forgets nothing. Toots when it is happy, and is afraid of the rat.",
    likes: { ...HERD_LIKES, run: 0.4, bubbles: 3, painting: 3, plant: 2.4 },
    habits: [{ name: "mockCharge", weight: 3, roams: true, plan: () => [{ do: "spook" }] }, { name: "dustBath", weight: 5, plan: () => [{ do: "groom", for: 5 }] }, { name: "trumpet", weight: 7, plan: () => [{ do: "trumpet" }] }, more(graze, 0.8)],
    joy: [{ do: "trumpet" }, { do: "cheer" }],
  },
  cow: {
    ...HERD, brisk: 0.75, melts: "mmmm", about: "Chews, thinks about it, and chews again. Then it runs about like a calf.",
    likes: { ...HERD_LIKES, trot: 1.8, loaf: 4, meow: 4, run: 0.7, zoomies: 1.2 },
    habits: [more(graze, 1.4), { name: "chewCud", weight: 7, plan: () => [{ do: "chewCud", for: 10 }] }, { name: "buck", weight: 2, plan: () => [{ do: "cheer" }] }],
  },
  pig: {
    ...HERD, brisk: 1.05, melts: "oink", about: "Cleverer than you think. Digs, rolls, and has already eaten it.",
    likes: { ...HERD_LIKES, trot: 1.8, dig: 4, rollOver: 4, sniff: 4, meow: 2.4, sleep: 1.6, coffee: 1.8 },
    habits: [{ name: "wallow", weight: 5, plan: () => [{ do: "groom", for: 5 }] }, { name: "truffles", weight: 7, roams: true, plan: ({ x, way }) => [{ do: "sniff", x: x + way * 40 }, { do: "dig", for: 2.2 }, { do: "nibble", for: 3 }] }],
  },
  sheep: {
    ...HERD, brisk: 1, melts: "meh", about: "A cloud on four legs. Goes where the others go, and jumps for no reason.",
    likes: { ...HERD_LIKES, trot: 1.8, hops: 3, meow: 3, sleep: 1.8 },
    habits: [graze, { name: "boing", weight: 5, plan: () => [{ do: "jump", high: 14 }, { do: "jump", high: 20 }, { do: "meow" }] }],
    joy: JUMPS_FOR_JOY,
  },
  panda: {
    brisk: 0.65, melts: "hehe", about: "Eats, rolls over, eats lying down. Works very hard at it.",
    likes: { rollOver: 5, loaf: 3, sleep: 2.4, tumble: 3, sit: 2, run: 0.2, painting: 2 },
    habits: [more(nibble, 1.7), more(yawn, 2)],
    joy: [{ do: "tumble" }, { do: "cheer" }],
  },
  raccoon: {
    brisk: 1.1, melts: "chrrr", about: "Out at night, washes its hands, and that was never your sandwich.",
    likes: { box: 3.4, dig: 1.8, fishing: 2 },
    habits: [nibble, { name: "washesHands", weight: 5, plan: () => [{ do: "groom", for: 5 }] }, { name: "armsUp", weight: 2, plan: () => [{ do: "armsUp" }] }],
    joy: [{ do: "armsUp" }, { do: "cheer" }],
  },
  rat: {
    brisk: 1.35, melts: "ee ee", about: "Small, quick and very polite. Cats think it is a game, and so does the rat.",
    likes: { sniff: 3, lookOut: 3.4, zoomies: 2, peek: 2, dig: 1.4, box: 2.4, book: 1.8 },
    habits: [nibble, more(washFace, 1.3), { name: "popcorn", weight: 4, plan: () => [{ do: "cheer" }] }],
    joy: [{ do: "lookOut" }, { do: "cheer" }],
  },
  koala: {
    brisk: 0.55, melts: "mmmh", about: "Awake for four hours a day, and not all at once. Holds on to things, mostly to a tree.",
    likes: { sleep: 6, loaf: 3, sit: 3, tree: 5, walk: 0.7, run: 0.1, dance: 0.5 },
    habits: [more(nibble, 1.3), more(yawn, 4), { name: "nodOff", weight: 6, plan: () => [{ do: "nodOff" }] }],
    joy: [{ do: "cheer" }],
  },
  capybara: {
    brisk: 0.7, melts: "prrk", about: "Friends with everybody. Nothing has ever upset it, least of all a hot bath.",
    likes: { sit: 4, loaf: 4, look: 1.6, sleep: 1.6, bath: 6, sunbathe: 2, run: 0.3, trot: 0.6, sniff: 1.4 },
    habits: [more(graze, 1.2), { name: "chewCud", weight: 4, plan: () => [{ do: "chewCud", for: 7 }] }, more(yawn, 1.5)],
    joy: [{ do: "cheer" }],
  },
  tortoise: {
    brisk: 0.36, melts: "hmmh", about: "At home wherever it goes. Slow, and there before you know it. Knock first.",
    likes: { walk: 1.6, sit: 0.4, loaf: 4, sleep: 2.4, sunbathe: 5, plant: 2, look: 1.6 },
    habits: [more(graze, 2), { name: "tuck", weight: 4, plan: () => [{ do: "tuck", for: 5 }] }, more(yawn, 1.5)],
    joy: [{ do: "cheer" }],
  },
  gecko: {
    brisk: 1.2, melts: "chk chk", about: "Stands still like a stone, and then it is somewhere else. Licks its own eyes.",
    likes: { statue: 2, run: 2.2, hunt: 3, pushUps: 3, lookOut: 1.6, sunbathe: 5, zoomies: 1.8, look: 2 },
    habits: [{ name: "licksEyes", weight: 6, plan: () => [{ do: "groom", for: 3 }] }, more(chatter, 1.5)],
    joy: [{ do: "pushUps" }, { do: "cheer" }],
  },
  strider: {
    ...HERD, brisk: 0.7, melts: "oooom", about: "Has no eyes and never needed any. Hears you think, and feels the ground with its tail.",
    likes: { walk: 2, run: 0.5, sniff: 0.6, sing: 2, look: 1.4 },
    habits: [{ name: "hearsFar", weight: 3, plan: () => [{ do: "lookOut" }] }, { name: "listen", weight: 7, plan: () => [{ do: "listen" }] }, { name: "knockGround", weight: 5, plan: () => [{ do: "knockGround" }] }, { name: "forgetFoot", weight: 4, plan: () => [{ do: "forgetFoot" }] }],
  },
  crestfox: {
    brisk: 1.2, melts: "krrr", about: "Out of a forest that is not on any map. Shows its crest, bows, and is gone between the trees.",
    likes: { sniff: 2.4, trot: 2, run: 1.6, dance: 2, lookOut: 1.4, telescope: 2.6, jump: 1.6 },
    habits: [{ name: "listen", weight: 4, plan: () => [{ do: "listen" }] }, { name: "display", weight: 5, plan: () => [{ do: "bow" }] }, more(playBow, 0.8), { name: "backtrack", weight: 4, roams: true, plan: () => [{ do: "backtrack" }] }, { name: "notHere", weight: 4, plan: () => [{ do: "notHere" }] }],
    joy: [{ do: "jump", high: 28 }, { do: "bow" }],
  },
  "thala-lizard": {
    brisk: 1.1, melts: "krrk krrk", about: "Up goes its neck, out of nowhere, to see who is there. Then it has to taste them.",
    likes: { walk: 1.4, run: 1.6, look: 2, lookOut: 0.6, statue: 2, hunt: 2, sunbathe: 4 },
    habits: [{ name: "crane", weight: 9, plan: () => [{ do: "crane" }] }, { name: "tasteAir", weight: 6, plan: () => [{ do: "tasteAir" }] }],
    joy: [{ do: "crane" }, { do: "cheer" }],
  },
  "oren-elder": {
    brisk: 0.62, melts: "hoooom", about: "Old, slow and kind. Talks with its tendrils, waits for flowers, and has never yet got a fire to burn.",
    likes: { walk: 1.4, loaf: 2, sit: 2, look: 1.6, sleep: 1.4, sniff: 1.4, blueFlower: 6, wetFire: 6 },
    habits: [more(yawn, 1.4), { name: "feels", weight: 3, plan: () => [{ do: "tasteAir" }] }],
    joy: [{ do: "cheer" }],
  },
  quiet: {
    brisk: 0.7, melts: "mmmm", about: "Only a thought, in a box, on legs. Nods to everybody, and wants to know what they are made of.",
    likes: { walk: 1.6, look: 2.4, statue: 2.4, lookOut: 0.4, sit: 0.6, dance: 0.6 },
    habits: [{ name: "float", weight: 8, plan: () => [{ do: "float" }] }, { name: "scan", weight: 6, plan: () => [{ do: "scan" }] }],
    joy: [{ do: "float" }, { do: "cheer" }],
  },
  "thala-glider": {
    brisk: 1.05, melts: "prrrt", about: "Cannot fly, only fall slowly. Rides on whoever has a back, and best of all on a strider.",
    likes: { jump: 4, hops: 2, travel: 2, sit: 1.6, sunbathe: 2, run: 0.8 },
    habits: [{ name: "airWings", weight: 6, plan: () => [{ do: "airWings" }] }, { name: "sail", weight: 7, roams: true, plan: ({ x, way }) => [{ do: "jump", x: x + way * 60, high: 58 }, { do: "airWings" }] }],
    joy: [{ do: "jump", high: 40 }, { do: "airWings" }],
  },
};
