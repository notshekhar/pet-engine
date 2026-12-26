/** Finds the beat: the low notes get louder at every one of them, again and again after the same time. */
import type { Beat } from "../engine/sounds/heard";

/** It listens back this far, in seconds. */
const LISTENS_BACK = 6;
/** In seconds from one beat to the next: 150 and 67 of them in a minute. Nobody dances faster or slower than that. */
const FASTEST = 0.4;
const SLOWEST = 0.9;
/** So much of the low notes has to come again after that time: 1 is all of it. Where that is less than sure it has to be the same time again and again: talking has another one every time. */
const SURE = 0.55;
const LIKELY = 0.24;
const STEADY_AFTER = 3;
/** Between two that are about as good it stays with the one it had. */
const STAYS_FOR = 0.6;
/** A change of less than this is no beat, in dB. */
const HARDLY = 1.5;
const MOST_RISE = 18;
/** Something was hit: so much louder from one moment to the next. A note that swells does not do that. So many it has to hear before it calls them drums. */
const HIT = 6;
const LEAST_HITS = 6;
/** Seconds that a beat goes on in its head when it does not hear it. */
const GOES_ON = 4;

type Rhythm = { readonly lag: number; readonly sure: number };

export class BeatFinder {
  readonly #perSecond: number;
  /** How much louder the low notes got in each moment, the oldest first. */
  #rises: number[] = [];
  #before = 0;
  /** Moments so far. */
  #now = 0;
  #lag = 0;
  #sameFor = 0;
  /** The last one it was sure of: moments from beat to beat, one of them, and when it found it. */
  #kept: { readonly lag: number; readonly at: number; readonly foundAt: number } | null = null;

  constructor(momentsPerSecond: number) {
    this.#perSecond = momentsPerSecond;
  }

  hear(low: number): void {
    const rise = low - this.#before;
    this.#before = low;
    this.#now++;
    this.#rises.push(rise > HARDLY ? Math.min(rise, MOST_RISE) : 0);
    if (this.#rises.length > LISTENS_BACK * this.#perSecond) this.#rises.shift();
  }

  /** Null when there is none, or none that anybody could dance to. */
  find(): Beat | null {
    if (this.#isBeating()) this.#kept = { lag: this.#lag, at: this.#lastBeat(this.#lag), foundAt: this.#now };
    if (!this.#kept || this.#now - this.#kept.foundAt > GOES_ON * this.#perSecond) return null;
    const { lag, at } = this.#kept;
    return { every: lag / this.#perSecond, next: (lag - ((this.#now - at) % lag)) / this.#perSecond };
  }

  /** Something else is played now. */
  forget(): void {
    this.#rises = [];
    this.#kept = null;
    this.#sameFor = 0;
  }

  #isBeating(): boolean {
    const rhythm = this.#rhythm();
    this.#sameFor = rhythm && Math.abs(rhythm.lag - this.#lag) <= 1 ? this.#sameFor + 1 : 0;
    this.#lag = rhythm?.lag ?? 0;
    return rhythm !== null && (rhythm.sure >= SURE || (rhythm.sure >= LIKELY && this.#sameFor >= STEADY_AFTER));
  }

  /** The time after which the most of it comes again. */
  #rhythm(): Rhythm | null {
    const { length } = this.#rises;
    if (length < LISTENS_BACK * this.#perSecond || this.#rises.filter((rise) => rise > HIT).length < LEAST_HITS) return null;
    const mean = this.#rises.reduce((sum, rise) => sum + rise, 0) / length;
    const rises = this.#rises.map((rise) => rise - mean);
    const all = rises.reduce((sum, rise) => sum + rise * rise, 0);
    // A drum is never quite on time for a moment this short: its neighbours count too.
    const again = (lag: number): number => rises.reduce((sum, rise, i) => (i < lag ? sum : sum + rise * (rises[i - lag]! + ((rises[i - lag - 1] ?? 0) + (rises[i - lag + 1] ?? 0)) / 2)), 0) / all;
    const lags = Array.from({ length: Math.round((SLOWEST - FASTEST) * this.#perSecond) + 1 }, (_, i) => Math.round(FASTEST * this.#perSecond) + i);
    const rhythms = lags.map((lag): Rhythm => ({ lag, sure: again(lag) }));
    const surest = (some: readonly Rhythm[]): Rhythm => some.reduce((best, one) => (one.sure > best.sure ? one : best), { lag: 0, sure: 0 });
    const [best, same] = [surest(rhythms), surest(rhythms.filter(({ lag }) => Math.abs(lag - this.#lag) <= 1))];
    return same.sure > best.sure * STAYS_FOR ? same : best;
  }

  /** The beats are where the most happens, `lag` moments apart. */
  #lastBeat(lag: number): number {
    const at = Array.from({ length: lag }, (_, first) => this.#rises.reduce((sum, rise, i) => (i % lag === first ? sum + rise : sum), 0));
    const first = at.indexOf(Math.max(...at));
    const last = this.#rises.length - 1;
    return this.#now - ((last - first) % lag);
  }
}
