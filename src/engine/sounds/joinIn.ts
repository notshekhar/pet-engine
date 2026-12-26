/** Music and talking go on for long. All of them join in when it begins, and again after a while. In between each does it in its own way. */
import { puff } from "../expressions";
import { setPlan } from "../ideas";
import { type ActionName, type Pet, chance, pickBetween } from "../pet";
import { canCome, isDoing } from "../surprises/cast";
import type { World } from "../surfaces";
import { mix } from "../vectors";
import { WAYS } from "./dance";
import { SOME_TUNE } from "./heard";
import { type Heard, type Listeners, isAsleep } from "./listeners";
import { hearMusic } from "./music";
import { nextNumber } from "./numbers";
import { hearVoice } from "./talk";

/** Seconds until all of them do it again: so much longer to a lullaby, and shorter when the place shakes. */
const DANCES_AGAIN = { least: 26, most: 50 } as const;
const WAITS = { calm: 1.5, wild: 0.5 } as const;
/** The chorus: so much more energy than there was in between, and all of them are up again. */
const CHORUS = 0.3;
const WATCHES_AGAIN = { least: 50, most: 110 } as const;

export function hearTune(all: Listeners, { what, at, beat, tune }: Heard, world: World, stopGames: () => void): void {
  const { energy, style } = tune ?? SOME_TUNE;
  const isLively = what === "music";
  const isNew = all.pets.every(({ music }) => !music);
  for (const pet of all.pets) hearMusic(pet, { beat, energy, style, isLively });
  const { hearing } = all;
  hearing.quietest = Math.min(hearing.quietest, energy);
  if (all.t < hearing.danceAt && energy < hearing.quietest + CHORUS) return;
  hearing.danceAt = all.t + pickBetween(all, DANCES_AGAIN.least, DANCES_AGAIN.most) * mix(WAITS.calm, WAITS.wild, energy);
  hearing.quietest = energy;
  // Nobody sleeps through drums.
  const dancers = all.pets.filter((pet) => canCome(pet) && (isLively || !isAsleep(pet)));
  if (!dancers.length) return;
  stopGames();
  const part = isLively ? nextNumber(all, dancers, world) : (pet: Pet) => [{ do: "dance", for: pickBetween(pet, 10, 14) } as const];
  for (const pet of dancers) setPlan(pet, [...(isNew ? [{ do: "hark", at, for: pickBetween(pet, 0.4, 1) } as const] : []), ...part(pet)]);
}

/** The beat is back, with all it has: everybody jumps, and goes on with the same move. */
export function hearDrop(all: Listeners, stopGames: () => void): void {
  const dancers = all.pets.filter((pet) => canCome(pet) && pet.music);
  if (dancers.length) stopGames();
  const way = Math.floor(chance(all) * WAYS);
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
