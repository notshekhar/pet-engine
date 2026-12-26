/** What a song feels like right now: how much energy is in it, and what kind of song it is. It is read anew all the time, so a quiet verse is not a loud chorus. */
import type { Style, Tune } from "../engine/sounds/heard";
import { type Labels, sureOf } from "./labels";

/** "Right now" is about so many seconds. Shorter, and they would change their minds within a bar. */
const NOW = 3;
/** Bands that are quieter than the loudest one by more than this, in dB, are not there. */
const DEEPEST = 50;
/** The upper notes and cymbals: this part of all bands. */
const HIGH = 0.3;
/**
 * Energy is not how loud it is, or it would go up and down with your volume keys. A band that gives all it has fills every
 * band from the bass to the cymbals; a piano fills a few. `full` is how far the bands are under the loudest one, and
 * `bright` how much more there is of the high ones, both in dB. The numbers are fitted to how exciting people found half
 * of the 767 songs of PMEmo. For the other half they go along with what people said at 0.72, where 1 is all the time.
 */
const ENERGY = { base: 1.38, full: 0.041, bright: 0.028 } as const;

/** What is in it, for each style. The most of it wins, if there is enough. */
const STYLES: readonly (readonly [Style, readonly string[]])[] = [
  ["rock", ["electric_guitar", "guitar", "bass_guitar", "cymbal"]],
  ["club", ["synthesizer", "disc_scratching", "electronic_organ", "theremin"]],
  ["soft", ["piano", "bowed_string_instrument", "violin_fiddle", "cello", "harp", "flute", "wind_instrument", "singing_bowl", "acoustic_guitar", "choir_singing", "orchestra", "organ"]],
];
const ENOUGH = 0.25;
export const NAMES_OF_STYLES: readonly string[] = STYLES.flatMap(([, names]) => names);
/** How much of what it is told about the instruments is new each time. */
const LISTENS = 0.25;

const mean = (numbers: readonly number[]): number => numbers.reduce((sum, one) => sum + one, 0) / numbers.length;

export class TuneReader {
  readonly #perSecond: number;
  #heard = 0;
  #energy = 0;
  readonly #styles = new Map<Style, number>();

  constructor(momentsPerSecond: number) {
    this.#perSecond = momentsPerSecond;
  }

  /** Nothing of silence, please: that is not a calm song. */
  hear(bands: readonly number[]): void {
    const loudest = Math.max(...bands);
    const under = bands.map((band) => Math.max(-DEEPEST, band - loudest));
    const split = Math.round(bands.length * (1 - HIGH));
    const energy = ENERGY.base + ENERGY.full * mean(under) + ENERGY.bright * (mean(under.slice(split)) - mean(under.slice(0, split)));
    this.#energy += (energy - this.#energy) * Math.max(1 / ++this.#heard, 1 / (NOW * this.#perSecond));
  }

  understand(labels: Labels): void {
    for (const [style, names] of STYLES) this.#styles.set(style, this.#sureOfStyle(style) * (1 - LISTENS) + sureOf(labels, names) * LISTENS);
  }

  get tune(): Tune {
    return { energy: Math.min(1, Math.max(0, this.#energy)), style: this.#style };
  }

  /** Another song. */
  forget(): void {
    this.#heard = this.#energy = 0;
    this.#styles.clear();
  }

  #sureOfStyle(style: Style): number {
    return this.#styles.get(style) ?? 0;
  }

  get #style(): Style {
    const [best] = STYLES.map(([style]) => style).sort((one, other) => this.#sureOfStyle(other) - this.#sureOfStyle(one));
    return best && this.#sureOfStyle(best) > ENOUGH ? best : "plain";
  }
}
