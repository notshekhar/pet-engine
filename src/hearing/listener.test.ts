import { describe, expect, test } from "bun:test";

import type { SoundName } from "../engine/sounds/heard";
import type { Labels } from "./labels";
import { type HeardSound, Listener, MOMENTS_PER_SECOND } from "./listener";

type LoudAt = (t: number) => number;
/** Seconds between two labels, as macOS tells them. */
const LABELS_EVERY = 0.75;

const BANDS = 40;
/** The lower half of what there is goes with the low notes, and the other half with all of it. `treble`: so much more, or less, of that. */
const bandsOf = (loud: number, low: number, treble: number): number[] => Array.from({ length: BANDS }, (_, i) => (i < BANDS / 2 ? low : loud + treble) - 15);

/** Plays something: how loud it is, how loud its low notes are, and what macOS takes it for. */
function play(listener: Listener, seconds: number, { loud, low = (t) => loud(t) - 20, treble = 0, labels = [] }: { loud: LoudAt; low?: LoudAt; treble?: number; labels?: Labels }): void {
  for (let i = 0; i < seconds * MOMENTS_PER_SECOND; i++) {
    const t = i / MOMENTS_PER_SECOND;
    listener.hear({ loud: loud(t), low: low(t), bands: bandsOf(loud(t), low(t), treble) });
    if (labels.length && i && Math.floor(t / LABELS_EVERY) !== Math.floor((t - 1 / MOMENTS_PER_SECOND) / LABELS_EVERY)) listener.understand(labels);
  }
}

function newListener(): { listener: Listener; told: HeardSound[]; names: () => SoundName[] } {
  const told: HeardSound[] = [];
  return { listener: new Listener((sound) => told.push(sound)), told, names: () => told.map(({ what }) => what) };
}

const SPEECH: Labels = [["speech", 0.98]];
/** Louder and quieter all the time, the way somebody talks. */
const talking: LoudAt = (t) => -24 + Math.sin(t * 11) * 6;

describe("what the ears make of a sound", () => {
  test("somebody who begins to talk is something new, and nothing to jump at", () => {
    const { listener, names } = newListener();
    play(listener, 12, { loud: talking, labels: SPEECH });
    expect(new Set(names())).toEqual(new Set(["start", "talk"]));
  });

  test("a bang out of the quiet is a fright", () => {
    const { listener, names } = newListener();
    play(listener, 3, { loud: () => -45 });
    play(listener, 1, { loud: () => -12 });
    expect(names()).toEqual(["start", "fright"]);
  });

  test("music with drums has a beat, and it tells when the next one comes", () => {
    const every = 0.5;
    let now = 0;
    const late: number[] = [];
    const listener = new Listener(({ beat }) => beat && late.push((now + beat.next) % every));
    const drum: LoudAt = (t) => {
      now = t;
      return -14 - Math.min(30, (t % every) * 90);
    };
    play(listener, 10, { loud: () => -14, low: drum, labels: [["music", 0.95], ["drum_kit", 0.6]] });
    expect(late.length).toBeGreaterThan(1);
    // Early is as good as late.
    for (const by of late) expect(Math.min(by, every - by)).toBeLessThan(0.06);
  });

  test("music without drums is calm, however it swells", () => {
    const { listener, told } = newListener();
    play(listener, 12, { loud: () => -20, low: (t) => -24 + Math.sin(t * 10.5) * 8, treble: -45, labels: [["music", 0.9], ["piano", 0.8]] });
    expect(told.at(-1)).toMatchObject({ what: "calmMusic", beat: null });
    expect(told.at(-1)!.tune).toMatchObject({ style: "soft" });
    expect(told.at(-1)!.tune!.energy).toBeLessThan(0.3);
  });

  test("a song that is too fast to follow is still one to dance to, and its kick drum is no gun", () => {
    const { listener, told, names } = newListener();
    const drums: LoudAt = (t) => -11 - (t % 0.19) * 40;
    play(listener, 12, { loud: drums, low: drums, labels: [["music", 0.9], ["drum_kit", 0.8], ["gunshot_gunfire", 0.65], ["electric_guitar", 0.7]] });
    expect(new Set(names())).toEqual(new Set(["start", "music"]));
    expect(told.at(-1)).toMatchObject({ what: "music", tune: { style: "rock" } });
    expect(told.at(-1)!.tune!.energy).toBeGreaterThan(0.75);
  });

  test("wild music without a beat to follow is danced to all the same", () => {
    const { listener, told } = newListener();
    // Hits that come when they like, never evenly.
    const since = (t: number): number => {
      let [at, gap] = [0, 0.2];
      for (let i = 1; at + gap <= t; i++) [at, gap] = [at + gap, 0.12 + ((i * i * 37) % 29) / 90];
      return t - at;
    };
    const hits: LoudAt = (t) => -9 - Math.min(30, since(t) * 60);
    play(listener, 14, { loud: hits, low: () => -30, labels: [["music", 0.9], ["drum_kit", 0.8]] });
    expect(told.at(-1)).toMatchObject({ what: "music", beat: null });
  });

  /** Half a second from one drum to the next. */
  const drumming = (hit: number): LoudAt => (t) => hit - Math.min(30, (t % 0.5) * 90);

  test("a song that is turned down is the same song", () => {
    const heardAt = (hit: number): HeardSound => {
      const { listener, told } = newListener();
      play(listener, 14, { loud: drumming(hit), low: drumming(hit - 4), labels: [["music", 0.9]] });
      return told.at(-1)!;
    };
    const [loud, quiet] = [heardAt(-9), heardAt(-29)];
    expect(quiet.what).toBe("music");
    expect(quiet.beat!.every).toBeCloseTo(loud.beat!.every, 2);
    expect(quiet.tune!.energy).toBeCloseTo(loud.tune!.energy, 1);
  });

  test("whoever raps is no television: there is a beat to it", () => {
    const { listener, names } = newListener();
    play(listener, 20, { loud: drumming(-10), low: drumming(-12), labels: [["speech", 0.85], ["music", 0.5]] });
    expect(names()).toContain("music");
    expect(names()).not.toContain("talk");
  });

  test("a loud song that begins is nothing to jump at", () => {
    const { listener, names } = newListener();
    play(listener, 6, { loud: drumming(-4), low: drumming(-6), labels: [["music", 0.9]] });
    expect(names()).not.toContain("fright");
  });

  test("a flute over a deep drone is no horror film", () => {
    const { listener, names } = newListener();
    play(listener, 40, { loud: () => -22, low: () => -24, labels: [["music", 0.9], ["flute", 0.8], ["theremin", 0.5]] });
    expect(names()).not.toContain("horror");
  });

  test("whispers over a drone, and then a scream: it is a horror film, until it is quiet for a while", () => {
    const { listener, told, names } = newListener();
    play(listener, 6, { loud: () => -30, low: () => -32, labels: [["whispering", 0.8], ["music", 0.4]] });
    play(listener, 2, { loud: () => -10, labels: [["screaming", 0.9]] });
    expect(names()).toContain("horror");
    told.length = 0;
    play(listener, 40, { loud: talking, labels: SPEECH });
    expect(names().filter((what) => what === "horror").length).toBeGreaterThan(3);
    told.length = 0;
    play(listener, 10, { loud: talking, labels: SPEECH });
    expect(names()).not.toContain("horror");
  });

  test("a drone alone, one scream alone, or a comedy with both is no horror film", () => {
    const { listener, names } = newListener();
    play(listener, 60, { loud: () => -28, low: () => -29, labels: [["music", 0.8], ["synthesizer", 0.8]] });
    expect(names()).not.toContain("horror");
    listener.forget();
    play(listener, 1.6, { loud: () => -10, labels: [["screaming", 0.9]] });
    play(listener, 10, { loud: talking, labels: [["laughter", 0.9], ["screaming", 0.6]] });
    expect(names()).not.toContain("horror");
  });

  test("it hears that somebody talks, and when they stop for breath", () => {
    const { listener, names } = newListener();
    play(listener, 8, { loud: talking, labels: SPEECH });
    expect(names().filter((what) => what === "talk").length).toBeGreaterThan(3);
    expect(names()).not.toContain("pause");
    play(listener, 0.7, { loud: () => -60 });
    expect(names().at(-1)).toBe("pause");
  });

  test("one word louder than the others is nothing to jump at", () => {
    const { listener, names } = newListener();
    // Words, with silence between them: after each of those the next one is much louder than it has just been.
    play(listener, 20, { loud: (t) => (t % 2 < 1.2 ? -16 + (Math.floor(t / 2) % 3) * 3 : -70), labels: SPEECH });
    expect(names()).not.toContain("fright");
  });

  test("the beat goes on in its head when the drums pause, and comes back with a drop", () => {
    const { listener, told, names } = newListener();
    const drum = (hit: number): LoudAt => (t) => hit - Math.min(30, (t % 0.5) * 90);
    const labels: Labels = [["music", 0.9]];
    play(listener, 14, { loud: () => -14, low: drum(-30), labels });
    expect(told.at(-1)!.what).toBe("music");
    told.length = 0;
    play(listener, 5, { loud: () => -18, low: () => -55, labels });
    expect(new Set(names())).toEqual(new Set(["music"]));
    play(listener, 3, { loud: () => -8, low: drum(-10), labels });
    expect(names()).toContain("drop");
  });

  test("knows who that was, and does not say it with every word", () => {
    const { listener, names } = newListener();
    play(listener, 3, { loud: talking, labels: [["dog", 0.9], ["dog_bark", 0.85]] });
    expect(names().filter((what) => what === "dog")).toHaveLength(1);
    play(listener, 2, { loud: talking, labels: [["cat", 0.7], ["cat_meow", 0.7]] });
    expect(names()).toContain("cat");
  });
});
