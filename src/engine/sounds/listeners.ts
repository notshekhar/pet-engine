/** All of them hear the same sound, and what they remember of it. */
import type { Pet, Seeded } from "../pet";
import type { Vec } from "../vectors";
import type { Beat, SoundName } from "./heard";

export interface Heard {
  readonly what: SoundName;
  /** Where it comes from. */
  readonly at: Vec;
  readonly beat: Beat | null;
}

export interface Hearing {
  /** How often they have heard each sound lately, and from when on they care again. */
  readonly habits: Map<SoundName, { times: number; last: number; nextAt: number }>;
  /** Something eerie is playing: until when, where, and who huddles in which place. */
  horror: { until: number; at: Vec; readonly places: ReadonlyMap<Pet, number> } | null;
  /** From then on music makes all of them dance at once, and talking makes them watch. In between each does it when it likes to. */
  danceAt: number;
  watchAt: number;
  /** Until then no game begins: they are still busy with what they have heard. */
  busyUntil: number;
}

export const newHearing = (): Hearing => ({ habits: new Map(), horror: null, danceAt: 0, watchAt: 0, busyUntil: 0 });

export interface Listeners extends Seeded {
  readonly pets: readonly Pet[];
  readonly t: number;
  readonly hearing: Hearing;
}

export const isAsleep = ({ plan }: Pet): boolean => plan[0]?.do === "rest" && plan[0].eyes === 0;
