/**
 * A voice, worked out like the rest of the body: cords that open and shut, breath that rushes past them, and a mouth that
 * rings with some notes more than with others while it opens and closes. No recording is played, so no two calls are the same.
 */
import { clamp, mix } from "../engine/vectors";

/** What something is at each part of a call, from 0 to 1. In between it goes evenly from one to the next. */
export type Curve = number | readonly (readonly [part: number, value: number])[];

/** One note a mouth rings with. */
export interface Ring {
  /** In Hz. */
  readonly at: Curve;
  readonly wide: number;
  readonly loud: number;
}

export interface Call {
  /** In seconds. */
  readonly lasts: number;
  /** How often the cords open and shut in a second. */
  readonly pitch: Curve;
  readonly loud: Curve;
  readonly mouth: readonly Ring[];
  /** Over this many Hz the cords make hardly anything: low for a howl, high for a scream. */
  readonly bright: number;
  /** How much of it is breath, from 0 to 1. */
  readonly breath: Curve;
  /** The cords beat against each other, or the lips flap: so often a second, and so much. */
  readonly rough?: { readonly hz: number; readonly deep: Curve };
  /** No two beats of the cords are quite alike: by so much they differ, from 0 to 1. */
  readonly uneven: number;
  /** The voice goes up and down: so often a second, and by this part of its pitch. */
  readonly shakes?: { readonly hz: number; readonly by: Curve };
}

/** Samples a second. Nothing over half of it can be heard in it, and no pet needs more. */
export const RATE = 24000;

/** What changes slowly is only worked out this often, in samples. */
const LOOKS_EVERY = 32;
/** How far a voice drifts from its pitch by itself. */
const DRIFTS = 0.012;

export function at(curve: Curve, part: number): number {
  if (typeof curve === "number") return curve;
  const after = curve.findIndex(([when]) => when >= part);
  if (after === 0) return curve[0]![1];
  if (after === -1) return curve.at(-1)![1];
  const [[from, one], [to, other]] = [curve[after - 1]!, curve[after]!];
  return mix(one, other, (part - from) / (to - from));
}

/** Lets only the notes round one through (a two-pole band-pass filter). */
class Resonator {
  #in = [0, 0];
  #out = [0, 0];
  #gain = 0;
  #back = [0, 0];

  tune(hz: number, wide: number): void {
    const turn = (2 * Math.PI * Math.min(hz, RATE * 0.45)) / RATE;
    const spread = Math.sin(turn) * Math.min(1, wide / (2 * hz));
    this.#gain = spread / (1 + spread);
    this.#back = [(2 * Math.cos(turn)) / (1 + spread), -(1 - spread) / (1 + spread)];
  }

  hear(sample: number): number {
    const [one, two] = this.#out as [number, number];
    const out = this.#gain * (sample - this.#in[1]!) + this.#back[0]! * one + this.#back[1]! * two;
    this.#in = [sample, this.#in[0]!];
    this.#out = [out, one];
    return out;
  }
}

/** Leaves out what is higher than `hz`, a little. */
const follows = (hz: number): number => 1 - Math.exp((-2 * Math.PI * hz) / RATE);

/** The jump at the end of each beat, rounded off: otherwise notes too high for `RATE` come back as wrong ones. */
function roundedJump(phase: number, step: number): number {
  if (phase < step) return 2 * (phase / step) - (phase / step) ** 2 - 1;
  if (phase > 1 - step) return ((phase - 1) / step) ** 2 + 2 * ((phase - 1) / step) + 1;
  return 0;
}

/** `chance`: random numbers from 0 to 1. The loudest moment of what comes out is 1. */
export function voiced(call: Call, chance: () => number): Float32Array<ArrayBuffer> {
  const sound = new Float32Array(Math.round(call.lasts * RATE));
  const rings = call.mouth.map(() => new Resonator());
  const softens = follows(call.bright);
  let [phase, cords, softer, drift, step, loud, breath, flaps] = [chance(), 0, 0, 0, 0, 0, 0, 1];
  let beat = { long: 1, strong: 1 };
  for (let i = 0; i < sound.length; i++) {
    if (i % LOOKS_EVERY === 0) {
      const [part, t] = [i / sound.length, i / RATE];
      drift = clamp(drift + (chance() - 0.5) * 0.4, -1, 1);
      const shake = call.shakes ? Math.sin(2 * Math.PI * call.shakes.hz * t) * at(call.shakes.by, part) : 0;
      step = (at(call.pitch, part) * (1 + shake + drift * DRIFTS)) / RATE;
      [loud, breath] = [at(call.loud, part), at(call.breath, part)];
      flaps = call.rough ? 1 - at(call.rough.deep, part) * (0.5 + 0.5 * Math.cos(2 * Math.PI * call.rough.hz * (1 + drift * 0.06) * t)) : 1;
      call.mouth.forEach((ring, k) => rings[k]!.tune(at(ring.at, part), ring.wide));
    }
    phase += step * beat.long;
    if (phase >= 1) {
      phase -= 1;
      beat = { long: 1 + (chance() - 0.5) * call.uneven, strong: 1 - chance() * call.uneven };
    }
    const saw = (1 - 2 * phase + roundedJump(phase, step)) * beat.strong;
    cords += (saw - cords) * softens;
    softer += (cords - softer) * softens;
    const air = (mix(softer * 2, (chance() * 2 - 1) * 0.7, breath)) * flaps;
    sound[i] = call.mouth.reduce((sum, ring, k) => sum + rings[k]!.hear(air) * ring.loud, 0) * loud;
  }
  return evened(sound);
}

/** Seconds in which it begins and ends, so that neither clicks. */
const FADES = 0.012;

function evened(sound: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const loudest = sound.reduce((most, sample) => Math.max(most, Math.abs(sample)), 1e-6);
  const fade = FADES * RATE;
  return sound.map((sample, i) => (sample / loudest) * Math.min(1, i / fade, (sound.length - 1 - i) / fade));
}
