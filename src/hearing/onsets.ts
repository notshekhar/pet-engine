/** How much begins in each moment: a drum, a note, a word. All bands count the same, so a bass guitar does not hide a hi-hat. */

/** In dB under the loudest band there has been lately: what is quieter is not heard. So a song is the same song when it is turned down. */
const HEARS_DOWN_TO = 50;
/** The loudest is forgotten this slowly, in dB a second. */
const SINKS = 2;
/** Moments back that a band is compared to: 0.06 s. */
const BACK = 3;
/** A drum out of nothing is one drum, in dB. */
const MOST = 12;

export class Onsets {
  readonly #perSecond: number;
  /** The last few moments, the oldest first. */
  #before: (readonly number[])[] = [];
  #loudest = -Infinity;

  constructor(momentsPerSecond: number) {
    this.#perSecond = momentsPerSecond;
  }

  /** By how many dB the bands got louder, on average. */
  hear(bands: readonly number[]): number {
    this.#loudest = Math.max(this.#loudest - SINKS / this.#perSecond, ...bands);
    const least = this.#loudest - HEARS_DOWN_TO;
    this.#before.push(bands);
    if (this.#before.length <= BACK) return 0;
    const was = this.#before.shift()!;
    const rises = bands.map((band, i) => Math.min(MOST, Math.max(0, Math.max(band, least) - Math.max(was[i]!, least))));
    return rises.reduce((sum, rise) => sum + rise, 0) / bands.length;
  }

  forget(): void {
    this.#before = [];
    this.#loudest = -Infinity;
  }
}
