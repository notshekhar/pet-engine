/**
 * Lets the pets be heard: softly, one at a time, and seldom. This goes on all day beside somebody who works, so most of what
 * they say is still only to be read.
 */
import { type Seeded, chance, pickBetween } from "../engine/pet";
import type { Pet } from "../engine/pet";
import { CALLS, type CallName, IN_A_ROW } from "./calls";
import { type Utterance, utteranceFor } from "./words";

/** Whatever makes it audible (speaker.ts). */
export interface Speaker {
  play(call: CallName, how: Playing): void;
}

export interface Playing {
  readonly pitch: number;
  /** From 0 to 1. */
  readonly loud: number;
  /** From -1, all the way to the left, to 1. */
  readonly side: number;
}

/** Seconds of quiet after a call, for all of them, and until the same one is heard again. A shout does not wait as long. */
const QUIET = { all: 14, same: 40, shouted: 5 } as const;
/** From one time to the next a voice is so much higher or lower. */
const VARIES = 0.05;

/** How long a call is heard, with all of its repeats, in seconds. */
export function secondsOf(call: CallName, pitch: number): number {
  const { times, apart } = IN_A_ROW[call] ?? { times: 1, apart: 0 };
  return (times - 1) * apart + CALLS[call].lasts / pitch;
}

export class Voices implements Seeded {
  seed: number;
  readonly #speaker: Speaker;
  /** In seconds. */
  #quietUntil = 0;
  readonly #quietFor = new Map<Pet["kind"], number>();

  constructor(speaker: Speaker, seed: number) {
    this.#speaker = speaker;
    this.seed = seed;
  }

  /** Takes what they have said since the last time. `sideOf`: from -1 to 1. It returns for how many seconds one of them is heard now. */
  hear(pets: readonly Pet[], now: number, isOn: boolean, sideOf: (pet: Pet) => number): number {
    let lasts = 0;
    for (const pet of pets) {
      const word = pet.said;
      pet.said = null;
      const utterance = isOn && word ? utteranceFor(pet.kind, word) : null;
      if (utterance && this.#mayBeHeard(pet, utterance, now)) lasts = Math.max(lasts, this.#play(pet, utterance, now, sideOf(pet)));
    }
    return lasts;
  }

  /** Never over your music, and never while somebody talks to you. */
  #mayBeHeard({ kind, music, voice }: Pet, { loud }: Utterance, now: number): boolean {
    if (music || voice) return false;
    if (loud === 1) return now >= this.#quietUntil - QUIET.all + QUIET.shouted;
    return now >= this.#quietUntil && now >= (this.#quietFor.get(kind) ?? 0);
  }

  #play({ kind }: Pet, { call, pitch, loud }: Utterance, now: number, side: number): number {
    const own = pitch * pickBetween(this, 1 - VARIES, 1 + VARIES);
    const lasts = secondsOf(call, own);
    this.#quietUntil = now + lasts + QUIET.all;
    this.#quietFor.set(kind, now + lasts + QUIET.same * (0.7 + chance(this) * 0.6));
    this.#speaker.play(call, { pitch: own, loud, side });
    return lasts;
  }
}
