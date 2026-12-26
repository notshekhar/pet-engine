/** Plays the pets' calls on a page. While nobody calls, nothing of the computer's sound is kept busy. */
import { CALLS, type CallName, IN_A_ROW } from "./calls";
import { RATE, voiced } from "./throat";
import type { Playing, Speaker } from "./voices";

/** How loud the loudest of them is, where 1 is as loud as the computer can. */
const LOUDEST = 0.16;
/** So many of each are made, and then they take turns. */
const TAKES = 3;
/** Milliseconds after the last one until the sound is given back. */
const LETS_GO_AFTER = 1500;

export class PageSpeaker implements Speaker {
  #context: AudioContext | null = null;
  readonly #takes = new Map<CallName, AudioBuffer[]>();
  #sleep: ReturnType<typeof setTimeout> | undefined;

  play(name: CallName, { pitch, loud, side }: Playing): void {
    const context = (this.#context ??= new AudioContext({ sampleRate: RATE, latencyHint: "playback" }));
    void context.resume();
    const { times, apart } = IN_A_ROW[name] ?? { times: 1, apart: 0 };
    const out = this.#way(context, loud, side);
    for (let i = 0; i < times; i++) this.#playOnce(context, this.#take(context, name), pitch, context.currentTime + i * apart, out);
    clearTimeout(this.#sleep);
    this.#sleep = setTimeout(() => void context.suspend(), (times * apart + CALLS[name].lasts / pitch) * 1000 + LETS_GO_AFTER);
  }

  #way(context: AudioContext, loud: number, side: number): AudioNode {
    const [gain, panner] = [context.createGain(), context.createStereoPanner()];
    gain.gain.value = LOUDEST * loud;
    // All the way to one side sounds as if the other speaker were broken.
    panner.pan.value = side * 0.7;
    gain.connect(panner).connect(context.destination);
    return gain;
  }

  #playOnce(context: AudioContext, take: AudioBuffer, pitch: number, at: number, out: AudioNode): void {
    const source = context.createBufferSource();
    source.buffer = take;
    source.playbackRate.value = pitch;
    source.connect(out);
    source.start(at);
  }

  #take(context: AudioContext, name: CallName): AudioBuffer {
    const takes = this.#takes.get(name) ?? [];
    this.#takes.set(name, takes);
    if (takes.length < TAKES) {
      const sound = voiced(CALLS[name], Math.random);
      const take = context.createBuffer(1, sound.length, RATE);
      take.copyToChannel(sound, 0);
      takes.push(take);
      return take;
    }
    // The one that has not been heard for the longest time.
    const next = takes.shift()!;
    takes.push(next);
    return next;
  }
}
