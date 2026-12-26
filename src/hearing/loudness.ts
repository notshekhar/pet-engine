/** How loud it has been: a bang is only a bang after something quieter. All in dB. */

/** The loudest there was is forgotten this slowly, in dB a second: a word after a pause is nothing new. */
const SINKS = 3;
/** Seconds that "now" and "lately" are, for the low notes. */
const NOW = 0.5;
const LATELY = 5;

export class Loudness {
  readonly #faint: number;
  readonly #perSecond: number;
  #peak: number;
  #low: { now: number; lately: number };

  constructor(faint: number, momentsPerSecond: number) {
    this.#faint = faint;
    this.#perSecond = momentsPerSecond;
    this.#peak = faint;
    this.#low = { now: faint, lately: faint };
  }

  hear(loud: number, low: number): void {
    this.#peak = Math.max(this.#peak - SINKS / this.#perSecond, loud, this.#faint);
    const heard = Math.max(low, this.#faint);
    this.#low.now += (heard - this.#low.now) / (NOW * this.#perSecond);
    this.#low.lately += (heard - this.#low.lately) / (LATELY * this.#perSecond);
  }

  /** The loudest there has been lately. */
  get peak(): number {
    return this.#peak;
  }

  /** How much more of the low notes there is now than lately. */
  get lowRise(): number {
    return this.#low.now - this.#low.lately;
  }

  forget(): void {
    this.#peak = this.#faint;
    this.#low = { now: this.#faint, lately: this.#faint };
  }
}
