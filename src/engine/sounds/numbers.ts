/** What all of them do together when there is music: one number after the other, and never the same one twice in a row. */
import { doesEver } from "../doings";
import type { IdeaName } from "../habits";
import { type ActionName, type Pet, type Plan, chance, pickBetween } from "../pet";
import { HEAD } from "../skeleton";
import { type World, roomOf } from "../surfaces";
import { type Vec, clamp } from "../vectors";
import { WAYS } from "./dance";
import type { Listeners } from "./listeners";

type Part = (pet: Pet, i: number) => readonly Plan[];
interface Together {
  readonly name: string;
  /** For at most so many: with ten of them nobody waits for the last solo. */
  readonly most?: number;
  readonly parts: (all: Listeners, inOrder: readonly Pet[], world: World) => Part;
}

const LASTS = { least: 10, most: 14 } as const;
const anyWay = (all: Listeners): number => Math.floor(chance(all) * WAYS);
const dance = (pet: Pet, how: Partial<Plan> = {}): Plan => ({ do: "dance", for: pickBetween(pet, LASTS.least, LASTS.most), ...how });

/** Whoever would never do it dances. */
const orDances = (pet: Pet, idea: IdeaName & ActionName, how: Partial<Plan> = {}): Plan => (doesEver(pet, idea) ? { do: idea, ...how } : dance(pet, { for: how.for ?? LASTS.least }));
const allDo = (idea: IdeaName & ActionName, seconds: number): Together["parts"] => () => (pet) => [orDances(pet, idea, { for: seconds })];

const SOLOS = ["sing", "drum", "pogo", "stomp", "whirl", "statue", "moonwalk"] as const;
const SOLO_LASTS = 3.6;
const headOf = (pet: Pet): Vec => pet.joints[HEAD]!;

/** One after the other is on, and the others look at it. */
const solos: Together["parts"] = (all, inOrder) => {
  const first = Math.floor(chance(all) * SOLOS.length);
  return (pet, i) => inOrder.map((soloist, turn): Plan => (turn === i ? orDances(pet, SOLOS[(first + i) % SOLOS.length]!, { for: SOLO_LASTS }) : { do: "nodAlong", at: headOf(soloist), for: SOLO_LASTS }));
};

const PARADES = 80;
/** All of them the same way, one behind the other, and back again. */
const parade: Together["parts"] = (all, inOrder, world) => {
  const way = chance(all) < 0.5 ? 1 : -1;
  return (pet) => [{ do: "strut", x: clamp(pet.x + way * PARADES, ...roomOf(pet, world)) }, { do: "strut", x: pet.x }];
};

/** Seconds until the next one comes in. */
const COMES_IN = 1.1;
const LONGEST_WAIT = 4;

const NUMBERS: readonly Together[] = [
  { name: "same", parts: (all) => { const way = anyWay(all); return (pet) => [dance(pet, { way })]; } },
  /** A wave of jumps from the left to the right. */
  { name: "wave", parts: (all) => { const way = anyWay(all); return (pet, i) => [dance(pet, { way, jumpsOn: (i + 1) % 8 })]; } },
  { name: "each", parts: (all) => { const first = Math.floor(chance(all) * SOLOS.length); return (pet, i) => [orDances(pet, SOLOS[(first + i) % SOLOS.length]!, { for: 6 }), dance(pet, { for: 6 })]; } },
  { name: "solos", most: 4, parts: solos },
  { name: "parade", parts: parade },
  { name: "whirls", parts: () => (pet, i) => [{ do: "whirl", way: i % 2 ? 1 : -1 }, dance(pet, { for: 5 })] },
  { name: "statues", parts: allDo("statue", 12) },
  { name: "choir", parts: () => (pet, i) => [{ do: "nodAlong", for: Math.min(LONGEST_WAIT, i * COMES_IN) }, orDances(pet, "sing", { for: 9 })] },
  { name: "stomps", parts: allDo("stomp", 9) },
];

/** What each of them has to do in the next one. */
export function nextNumber(all: Listeners, dancers: readonly Pet[], world: World): (pet: Pet) => readonly Plan[] {
  const possible = NUMBERS.filter(({ name, most = Infinity }) => name !== all.hearing.number && dancers.length <= most);
  const next = possible[Math.floor(chance(all) * possible.length)]!;
  all.hearing.number = next.name;
  const inOrder = [...dancers].sort((one, other) => one.x - other.x);
  const part = next.parts(all, inOrder, world);
  return (pet) => part(pet, inOrder.indexOf(pet));
}
