/** Whatever a pet does right now, it hears what plays: its head goes along with the beat, and its eyes to whoever talks. */
import type { Action, ActionName, Pet, Want } from "../pet";
import { STEP } from "../skeleton";
import { pulse, sideOn } from "./moves";
import { towards } from "./talk";

/** Its head is free while it does these. */
const HEAD_IS_FREE: ReadonlySet<ActionName> = new Set(["rest", "go", "sniff", "waitFor"]);
/** Seconds that it looks at whoever talks, out of so many. */
const LISTENS = { for: 1.6, every: 4 } as const;

export function goAlong({ music, voice, step }: Pet, action: Action, want: Want): void {
  if (!HEAD_IS_FREE.has(action.do) || want.eyes === 0) return;
  if (music) {
    const beat = Math.floor(music.beats);
    const part = music.beats - beat;
    if (music.isLively) {
      want.nod -= pulse(part) * 0.15;
      want.dip = (want.dip ?? 0) + 0.3 + pulse(part) * 0.35;
    } else want.tilt = (want.tilt ?? 0) + sideOn(beat) * Math.sin(part * Math.PI) * 0.16;
  } else if (voice && action.do === "rest" && (step * STEP) % LISTENS.every < LISTENS.for) want.look = towards(voice.at);
}
