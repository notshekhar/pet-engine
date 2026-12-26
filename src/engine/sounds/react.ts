/** All of them hear the same sound. Whoever hears it all the time soon does not turn its head any more. */
import { puff } from "../expressions";
import { setPlan } from "../ideas";
import { type Pet, type Plan, chance, pickBetween } from "../pet";
import { canCome } from "../surprises/cast";
import type { World } from "../surfaces";
import { ANSWERS } from "./answers";
import type { SoundName } from "./heard";
import { hearHorror } from "./horror";
import { hearDrop, hearPause, hearTalk, hearTune } from "./joinIn";
import { type Heard, type Listeners, isAsleep } from "./listeners";

/** Seconds until they answer the same sound again: after the first time, the second and so on. */
const ANSWERS_AGAIN = [5, 12, 30, 70, 150] as const;
/** A bang is a bang, a few times. */
const JUMPS_AGAIN = [3, 5, 9, 20, 60] as const;
/** Most answers are over after so many seconds. */
const ANSWERS_FOR = 6;
/** After so many seconds without it it is new again. */
const FORGETS_AFTER = 600;

function cares({ hearing: { habits }, t }: Listeners, what: SoundName): boolean {
  const before = habits.get(what);
  if (before && t < before.nextAt) return false;
  const times = before && t - before.last < FORGETS_AFTER ? before.times + 1 : 1;
  const waits = what === "fright" ? JUMPS_AGAIN : ANSWERS_AGAIN;
  habits.set(what, { times, last: t, nextAt: t + waits[Math.min(times, waits.length) - 1]! });
  return true;
}

/** These wake nobody. */
const SOFT: ReadonlySet<SoundName> = new Set(["start", "snore", "bird", "food", "laughter", "sneeze", "water"]);

/** They hear it. `stopGames`: they drop what they were doing together, before any of them gets something else to do. */
export function react(all: Listeners, heard: Heard, world: World, stopGames: () => void): void {
  const { what, at } = heard;
  if (what === "horror") return hearHorror(all, heard, world, stopGames);
  // It has their hair on end already. Only a bang can make it worse.
  if (all.hearing.horror && what !== "fright") return;
  if (what === "music" || what === "calmMusic") return hearTune(all, heard, world, stopGames);
  if (what === "talk") return hearTalk(all, heard, stopGames);
  if (what === "drop") return hearDrop(all, stopGames);
  if (what === "pause") return hearPause(all);
  if (!cares(all, what)) return;
  const awake = all.pets.filter((pet) => canCome(pet) && !(SOFT.has(what) && isAsleep(pet)));
  if (awake.length) {
    stopGames();
    all.hearing.busyUntil = all.t + ANSWERS_FOR;
  }
  awake.forEach((pet, i) => {
    const answer = ANSWERS[what](pet, at, world);
    if (what === "fright") startle(pet, i, answer ?? []);
    else if (answer) setPlan(pet, [{ do: "rest", for: i * 0.12 + chance(pet) * 0.3 }, ...answer]);
  });
}

/** Off the floor, all its hair on end, and the one beside it a blink later. */
function startle(pet: Pet, i: number, then: readonly Plan[]): void {
  pet.fluff.at = 1.9;
  puff(pet, "!!");
  setPlan(pet, [...(i ? [{ do: "rest", for: i * 0.05 } as const] : []), { do: "flinch", x: pet.x, high: pickBetween(pet, 8, 15) }, ...then]);
}
