/**
 * Finds the beat, and knows how sure it is of it. It always keeps every beat in mind that there could be, each tempo and
 * each place in it, and how likely each of them is. When something begins (onsets.ts), those that have a beat right then get
 * likelier, and those that do not, less. This is a filter over tempo and place, as in Whiteley, Cemgil and Godsill,
 * "Bayesian Modelling of Temporal Structure in Musical Audio" (2006), with nothing but the past to go by.
 */
import type { Beat } from "../engine/sounds/heard";

/** In seconds from one beat to the next: 176 and 60 of them in a minute. */
const FASTEST = 0.34;
const SLOWEST = 1;
/** Most songs have about this many, and people tap to the others at half or twice their speed. In octaves. */
const USUAL = { every: 0.52, within: 0.7 } as const;
/** How soon a song may change its tempo from one beat to the next: the larger the less. */
const KEEPS_TEMPO = 60;
/** How much one onset says, for each time that it is as strong as they usually are. */
const SAYS = 0.8;
const STRONGEST = 4;
const WEAKEST = -1;
/** Seconds of what onsets are like "usually". */
const LATELY = 3;
/** Moments that a beat lasts. */
const LASTS = 2;
/** Tempos this near are the same one, in moments. */
const NEAR = 2;
/** So sure it has to be to begin, and so unsure to stop: from 0 to 1. In 900 songs it was right in 9 of 10 when it was surer than 0.85. */
const BEGINS = 0.72;
const ENDS = 0.5;

/** One tempo: moments from beat to beat, and how likely each number of moments since the last beat is. */
interface Tempo {
  readonly every: number;
  likely: Float64Array;
}

const sumOf = (numbers: Float64Array): number => numbers.reduce((sum, one) => sum + one, 0);

export class BeatFinder {
  readonly #perSecond: number;
  readonly #usual: readonly number[];
  /** From each tempo to each other one. */
  readonly #changes: readonly (readonly number[])[];
  #tempos: readonly Tempo[] = [];
  /** What onsets are like lately, and how much they differ. */
  #mean = 0;
  #spread = 0;
  #heard = 0;
  #isSure = false;

  constructor(momentsPerSecond: number) {
    this.#perSecond = momentsPerSecond;
    const [fastest, slowest] = [Math.round(FASTEST * momentsPerSecond), Math.round(SLOWEST * momentsPerSecond)];
    const every = Array.from({ length: slowest - fastest + 1 }, (_, i) => fastest + i);
    this.#usual = every.map((one) => Math.exp(-0.5 * (Math.log2(one / momentsPerSecond / USUAL.every) / USUAL.within) ** 2));
    this.#changes = every.map((from) => {
      const likely = every.map((to) => Math.exp(-KEEPS_TEMPO * Math.abs(from / to - 1)));
      const all = likely.reduce((sum, one) => sum + one, 0);
      return likely.map((one) => one / all);
    });
    this.#begin(every);
  }

  /** `onset`: how much begins in this moment. */
  hear(onset: number): void {
    const says = Math.exp(SAYS * this.#strengthOf(onset));
    const over = this.#tempos.map(({ likely }) => likely.at(-1)!);
    let all = 0;
    this.#tempos.forEach((tempo, to) => {
      const { likely } = tempo;
      likely.copyWithin(1, 0);
      likely[0] = over.reduce((sum, one, from) => sum + one * this.#changes[from]![to]!, 0);
      for (let i = 0; i < LASTS; i++) likely[i]! *= says;
      all += sumOf(likely);
    });
    for (const { likely } of this.#tempos) for (let i = 0; i < likely.length; i++) likely[i]! /= all;
  }

  /** Null when there is none, or when it could as well be another one. */
  find(): Beat | null {
    const { every, part, sure } = this.#likeliest();
    this.#isSure = sure > (this.#isSure ? ENDS : BEGINS);
    if (!this.#isSure) return null;
    return { every: every / this.#perSecond, next: ((1 - part) * every) / this.#perSecond };
  }

  /** Something else is played now. */
  forget(): void {
    this.#mean = this.#spread = this.#heard = 0;
    this.#isSure = false;
    this.#begin(this.#tempos.map(({ every }) => every));
  }

  /** Any of them, but rather one that songs have. */
  #begin(every: readonly number[]): void {
    const all = this.#usual.reduce((sum, one) => sum + one, 0);
    this.#tempos = every.map((one, i) => ({ every: one, likely: new Float64Array(one).fill(this.#usual[i]! / all / one) }));
  }

  /** Against what there has been lately: 0 is as strong as any. */
  #strengthOf(onset: number): number {
    const fresh = Math.max(1 / ++this.#heard, 1 / (LATELY * this.#perSecond));
    this.#mean += (onset - this.#mean) * fresh;
    this.#spread += ((onset - this.#mean) ** 2 - this.#spread) * fresh;
    return this.#spread > 0 ? Math.min(STRONGEST, Math.max(WEAKEST, (onset - this.#mean) / Math.sqrt(this.#spread))) : 0;
  }

  /** `part`: how much of the way from the last beat to the next is over. `sure`: how much all that is likely agrees on it. */
  #likeliest(): { every: number; part: number; sure: number } {
    const likely = this.#tempos.map((tempo) => sumOf(tempo.likely));
    const best = likely.reduce((most, _, i) => (nearby(likely, i, 1) > nearby(likely, most, 1) ? i : most), 0);
    let [ahead, across] = [0, 0];
    for (const tempo of this.#tempos.slice(Math.max(0, best - NEAR), best + NEAR + 1)) {
      tempo.likely.forEach((one, i) => {
        const turn = (i / tempo.every) * Math.PI * 2;
        ahead += one * Math.cos(turn);
        across += one * Math.sin(turn);
      });
    }
    const part = Math.atan2(across, ahead) / (Math.PI * 2);
    return { every: this.#tempos[best]!.every, part: part < 0 ? part + 1 : part, sure: Math.hypot(ahead, across) };
  }
}

const nearby = (numbers: readonly number[], at: number, by: number): number => numbers.slice(Math.max(0, at - by), at + by + 1).reduce((sum, one) => sum + one, 0);
