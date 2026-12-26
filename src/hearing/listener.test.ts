import { describe, expect, test } from "bun:test";

import type { SoundName } from "../engine/sounds/heard";
import type { Labels } from "./labels";
import { type HeardSound, Listener, MOMENTS_PER_SECOND } from "./listener";

type LoudAt = (t: number) => number;
/** Seconds between two labels, as macOS tells them. */
const LABELS_EVERY = 0.75;

/** Plays something: how loud it is, how loud its low notes are, and what macOS takes it for. */
function play(listener: Listener, seconds: number, { loud, low = (t) => loud(t) - 20, labels = [] }: { loud: LoudAt; low?: LoudAt; labels?: Labels }): void {
  for (let i = 0; i < seconds * MOMENTS_PER_SECOND; i++) {
    const t = i / MOMENTS_PER_SECOND;
    listener.hear({ loud: loud(t), low: low(t) });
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
    play(listener, 12, { loud: () => -20, low: (t) => -24 + Math.sin(t * 10.5) * 8, labels: [["music", 0.9], ["piano", 0.8]] });
    expect(told.at(-1)).toEqual({ what: "calmMusic", beat: null });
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
