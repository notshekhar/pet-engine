/** What each animal is like: what it says about itself, how fast it lives, what it loves to do, and what only it does. */
import type { PetKind } from "./animals";
import { CAT, DOG, DOG_LIKES, type Nature, chatter, more, playBow, rub, spook, washFace, wonder, yawn } from "./habits";
import type { Pet } from "./pet";
import { ZOO_NATURES } from "./zooNature";

export type { Habit, IdeaName, Nature } from "./habits";

export const NATURES: Record<PetKind, Nature> = {
  black: {
    ...CAT, about: "A hunter of the night. Creeps up on things, and is spooked by nothing at all.",
    likes: { stalk: 3, hunt: 2.6, peek: 2, lookOut: 1.5, dance: 0.4, pushUps: 0.3, telescope: 2.6, fishing: 2 },
    habits: [more(spook, 2.2), more(chatter, 1.6), rub],
  },
  ginger: {
    ...CAT, brisk: 1.15, about: "One brain cell, all heart. Races about, falls over and wants a cuddle.",
    likes: { zoomies: 3, tumble: 2.6, chaseTail: 2.6, box: 2, rollOver: 1.8, groom: 0.5, fishing: 2.6, campfire: 1.6 },
    habits: [more(rub, 2.4), spook, chatter],
  },
  siamese: {
    ...CAT, about: "Talks all day long, and expects an answer.",
    likes: { meow: 5, hello: 2.5, lookOut: 1.5, sleep: 0.5, loaf: 0.4, guitar: 3 },
    habits: [{ name: "gossip", weight: 8, plan: () => [{ do: "gossip" }] }, chatter, rub, more(spook, 0.6)],
  },
  tuxedo: {
    ...CAT, about: "A gentleman. Always clean, never in a hurry, and he bows.",
    likes: { groom: 3.4, hello: 2.4, dance: 2, dig: 0.2, tumble: 0.3, zoomies: 0.4, coffee: 3, book: 1.8 },
    habits: [{ name: "bow", weight: 6, plan: () => [{ do: "bow" }] }, more(rub, 0.6), chatter],
  },
  calico: {
    ...CAT, about: "A diva with a temper. Turns her back on you, and still checks that you look.",
    likes: { groom: 2, play: 1.4, hello: 0.4, sneeze: 1.4, painting: 3 },
    habits: [{ name: "sulk", weight: 6.5, plan: () => [{ do: "sulk" }] }, more(spook, 1.5), chatter],
  },
  british: {
    ...CAT, brisk: 0.75, about: "Calm, round and polite. Mostly sits there and thinks.",
    likes: { loaf: 6, sit: 3, look: 2, run: 0.2, zoomies: 0.15, tumble: 0.2, hops: 0.3, dance: 0.4, book: 3, coffee: 2 },
    habits: [more(yawn, 3), rub, more(spook, 0.3)],
  },
  persian: {
    ...CAT, brisk: 0.65, about: "Royalty. Naps, washes and does nothing twice.",
    likes: { groom: 4, loaf: 5, sleep: 3, sit: 2, run: 0.1, zoomies: 0.1, tumble: 0, pushUps: 0, dig: 0.1, hops: 0.2, jump: 0.5, sunbathe: 3, skateboard: 0.2 },
    habits: [more(yawn, 5), { name: "sulk", weight: 2.5, plan: () => [{ do: "sulk" }] }],
  },
  munchkin: {
    ...CAT, brisk: 1.2, about: "Short legs, big plans. Stands up like a meerkat to see what it misses.",
    likes: { lookOut: 6, zoomies: 2.6, hops: 2.6, box: 2, peek: 1.6, skateboard: 3 },
    habits: [more(rub, 1.2), spook, chatter],
  },
  shiba: {
    ...DOG, brisk: 1, melts: "hmf", about: "Stubborn and dramatic. Says no, lies down, and screams if it has to.",
    likes: { ...DOG_LIKES, chaseTail: 1.8, fetch: 1, loaf: 1, campfire: 2.2 },
    habits: [{ name: "refuse", weight: 5, plan: () => [{ do: "refuse" }] }, { name: "scream", weight: 4, plan: () => [{ do: "scream" }] }, more(playBow, 0.5), wonder],
  },
  corgi: {
    ...DOG, brisk: 1.25, about: "Sunshine on short legs. Shakes its behind, then lies flat as a pancake.",
    likes: { ...DOG_LIKES, chaseTail: 1.8, zoomies: 2.8, hello: 1.8, trot: 1.6, skateboard: 2.6 },
    habits: [{ name: "shimmy", weight: 5, plan: () => [{ do: "shimmy" }] }, { name: "sploot", weight: 5, plan: () => [{ do: "sploot" }] }, playBow, wonder],
  },
  dachshund: {
    ...DOG, about: "Small dog, huge opinion. Follows every trail, digs, and barks at things you cannot see.",
    likes: { ...DOG_LIKES, chaseTail: 1.8, sniff: 4, dig: 4, lookOut: 0.5 },
    habits: [{ name: "guard", weight: 6, plan: () => [{ do: "guard" }] }, playBow, wonder, { name: "burrow", weight: 3, roams: true, plan: ({ x, way }) => [{ do: "sniff", x: x + way * 45 }, { do: "dig", for: 3.6 }, { do: "guard" }] }],
  },
  rabbit: {
    brisk: 1.1, melts: "tk tk", about: "Jumps with a twist when it is happy, thumps when it is not, and washes its ears.",
    likes: { hops: 4, lookOut: 2.2, rollOver: 1.6, dig: 1.8, box: 0.7, sniff: 1.6, scratch: 1.4, plant: 3.4 },
    habits: [{ name: "binky", weight: 7, roams: true, plan: ({ x, way }) => [{ do: "go", x: x + way * 40, pace: "run" }, { do: "binky" }, { do: "binky" }] }, { name: "thump", weight: 3.5, plan: () => [{ do: "thump" }] }, washFace],
    joy: [{ do: "binky" }, { do: "binky" }, { do: "cheer" }],
  },
  fox: {
    brisk: 1.1, melts: "hehehe", about: "Sly and quick. Listens for mice, dives after them and laughs about it.",
    likes: { sniff: 2, dig: 1.6, hunt: 1.6, zoomies: 1.5, peek: 1.4, meow: 1.5, campfire: 2.6, guitar: 1.6 },
    habits: [{ name: "mousing", weight: 8, roams: true, plan: ({ x, way }) => [{ do: "listen", x: x + way * MOUSE_IS }, { do: "jump", x: x + way * MOUSE_IS, high: 34 }, { do: "dig", for: 1.3 }] }, { name: "cackle", weight: 3.5, plan: () => [{ do: "cackle" }] }, more(playBow, 0.7)],
    joy: [{ do: "jump", high: 26 }, { do: "cackle" }],
    runsInDreams: true,
  },
  "red-panda": {
    brisk: 0.85, melts: "wheek", about: "Shy and soft. Puts both arms up to look terrible, and nobody is afraid.",
    likes: { travel: 1.6, rollOver: 2.4, sleep: 1.6, loaf: 2, lookOut: 1.6, zoomies: 0.5, run: 0.5, painting: 2, sunbathe: 1.8 },
    habits: [{ name: "armsUp", weight: 7, plan: () => [{ do: "armsUp" }] }, washFace, more(yawn, 2)],
    joy: [{ do: "armsUp" }, { do: "cheer" }],
  },
  ...ZOO_NATURES,
};

/** How far in front of a fox the mouse is that it hears, in cm. */
const MOUSE_IS = 34;

export const natureOf = ({ kind }: Pick<Pet, "kind">): Nature => NATURES[kind];
