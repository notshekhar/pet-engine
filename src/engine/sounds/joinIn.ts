/** Music and talking go on for long. All of them join in when it begins, and again after a while. In between each does it when it likes to. */
import { puff } from "../expressions";
import { setPlan } from "../ideas";
import { type ActionName, type Pet, type Plan, chance, pickBetween } from "../pet";
import { canCome, isDoing } from "../surprises/cast";
import { type Heard, type Listeners, isAsleep } from "./listeners";
import { MOVES } from "./moves";
import { hearMusic } from "./music";
import { hearVoice } from "./talk";

/** Seconds until all of them do it again. */
const DANCES_AGAIN = { least: 45, most: 90 } as const;
const WATCHES_AGAIN = { least: 50, most: 110 } as const;

export function hearTune(all: Listeners, { at, beat }: Heard, stopGames: () => void): void {
  for (const pet of all.pets) hearMusic(pet, beat);
  if (all.t < all.hearing.danceAt) return;
  all.hearing.danceAt = all.t + pickBetween(all, DANCES_AGAIN.least, DANCES_AGAIN.most);
  // Nobody sleeps through drums.
  const dancers = all.pets.filter((pet) => canCome(pet) && (beat !== null || !isAsleep(pet)));
  if (dancers.length) stopGames();
  const dance = beat && dancers.length > 1 ? newDance(all, dancers) : () => ({});
  for (const pet of dancers) setPlan(pet, [{ do: "hark", at, for: pickBetween(pet, 0.6, 1.4) }, { do: "dance", for: pickBetween(pet, 10, 14), ...dance(pet) }]);
}

type Part = Pick<Plan, "way" | "jumpsOn">;

/** All of them the same move, or a wave of jumps from the left to the right, or each as it likes. */
function newDance(all: Listeners, dancers: readonly Pet[]): (pet: Pet) => Part {
  const kind = Math.floor(chance(all) * 3);
  if (kind === 2) return () => ({});
  const way = Math.floor(chance(all) * MOVES.length);
  if (kind === 1) return () => ({ way });
  const inOrder = [...dancers].sort((one, other) => one.x - other.x);
  return (pet) => ({ way, jumpsOn: inOrder.indexOf(pet) + 1 });
}

/** The beat is back, with all it has: everybody jumps, and goes on with the same move. */
export function hearDrop(all: Listeners, stopGames: () => void): void {
  const dancers = all.pets.filter((pet) => canCome(pet) && pet.music);
  if (dancers.length) stopGames();
  const way = Math.floor(chance(all) * MOVES.length);
  dancers.forEach((pet, i) => {
    if (i === 0) puff(pet, "woo!");
    setPlan(pet, [{ do: "jump", x: pet.x, high: pickBetween(pet, 8, 13) }, { do: "dance", way, for: 8 }]);
  });
}

/** Not everybody cares for television. */
const CARES = 0.8;

export function hearTalk(all: Listeners, { at }: Heard, stopGames: () => void): void {
  for (const pet of all.pets) hearVoice(pet, at);
  if (all.t < all.hearing.watchAt) return;
  all.hearing.watchAt = all.t + pickBetween(all, WATCHES_AGAIN.least, WATCHES_AGAIN.most);
  const watchers = all.pets.filter((pet) => canCome(pet) && !isAsleep(pet) && chance(pet) < CARES);
  if (watchers.length) stopGames();
  for (const pet of watchers) setPlan(pet, [{ do: "rest", for: pickBetween(pet, 0.1, 0.9) }, { do: "watch", at, for: pickBetween(pet, 10, 18) }]);
}

/** Whoever does nothing much can say something. */
const HAS_TIME: ReadonlySet<ActionName> = new Set(["watch", "rest"]);

/** Whoever talks stops for breath. One of them has waited for that: those who watch first of all, and a siamese before all others. */
export function hearPause(all: Listeners): void {
  const ready = all.pets.filter((pet) => pet.voice && canCome(pet) && !pet.mate && !isAsleep(pet) && HAS_TIME.has(pet.plan[0]?.do ?? "go"));
  const watching = ready.filter((pet) => isDoing(pet, "watch"));
  const some = watching.length ? watching : ready;
  const one = some.find(({ kind }) => kind === "siamese") ?? some[Math.floor(chance(all) * some.length)];
  one?.plan.unshift({ do: "reply", t: 0 });
}
