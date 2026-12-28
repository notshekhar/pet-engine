import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";

import type { PetSound } from "../life/life";
import type { Ears, OnHeard } from "./ears";
import { Hearing } from "./hearing";
import { soundPlace } from "./soundPlace";

const AREA = { x: 0, y: 33, width: 1500, height: 947 };
const BROWSER = 7;
const EDITOR = 8;
const window = (app: number, x: number, y: number, width: number, height: number) => ({ app, x, y, width, height });

describe("where a sound comes from", () => {
  const windows = [window(EDITOR, 0, 33, 1500, 900), window(BROWSER, 900, 133, 400, 300), window(BROWSER, 100, 133, 400, 300)];
  test("the front window of the app that plays it", () => {
    expect(soundPlace([AREA], windows, [BROWSER], 0)).toEqual({ x: 1100, y: 250 });
  });
  test("in it, the side that is louder", () => {
    expect(soundPlace([AREA], windows, [BROWSER], -0.5).x).toBe(1000);
  });
  test("from above when the app has no window here", () => {
    const { x, y } = soundPlace([AREA], windows, [99], 0.5);
    expect(x).toBe(1125);
    expect(y).toBeLessThan(AREA.height / 2);
  });
});

/** A computer that plays something when we say so. */
class FakeEars implements Ears {
  playing: number[] = [];
  isAllowed = true;
  asked = 0;
  hear: OnHeard | null = null;
  canHear = (): boolean => true;
  players = (): readonly number[] => this.playing;
  listen(hear: OnHeard): boolean {
    this.asked++;
    this.hear = this.isAllowed ? hear : null;
    return this.isAllowed;
  }
  unlisten(): void {
    this.hear = null;
  }
}

describe("listening along", () => {
  beforeEach(() => void jest.useFakeTimers());
  afterEach(() => void jest.useRealTimers());

  const setUp = (): { ears: FakeEars; hearing: Hearing; told: PetSound[] } => {
    const ears = new FakeEars();
    const told: PetSound[] = [];
    return { ears, told, hearing: new Hearing({ ears, areas: () => [AREA], windows: () => [window(BROWSER, 900, 133, 400, 300)], tell: (sound) => told.push(sound) }) };
  };

  test("only while something plays, and never when it is off", () => {
    const { ears, hearing } = setUp();
    expect(ears.asked).toBe(0);
    hearing.isOn = true;
    expect(ears.hear).not.toBeNull();
    jest.advanceTimersByTime(10_000);
    expect(ears.hear).toBeNull();
    ears.playing = [BROWSER];
    jest.advanceTimersByTime(1000);
    expect(ears.hear).not.toBeNull();
    hearing.isOn = false;
    expect(ears.hear).toBeNull();
    jest.advanceTimersByTime(10_000);
    expect(ears.hear).toBeNull();
  });

  test("tells what it was, and where", () => {
    const { ears, hearing, told } = setUp();
    ears.playing = [BROWSER];
    hearing.isOn = true;
    jest.advanceTimersByTime(1000);
    ears.hear!("moment", [-20, 0, -40, []]);
    expect(told).toEqual([{ what: "start", x: 1100, y: 250, beat: null, tune: null }]);
  });

  test("the pets' own calls are neither heard nor taken for an app that plays something", () => {
    const { ears, hearing, told } = setUp();
    hearing.isOn = true;
    jest.advanceTimersByTime(10_000);
    hearing.coverFor(1);
    ears.playing = [EDITOR];
    jest.advanceTimersByTime(1500);
    expect(ears.hear).toBeNull();
    ears.playing = [BROWSER];
    jest.advanceTimersByTime(3000);
    hearing.coverFor(1);
    ears.hear!("moment", [-20, 0, -40, []]);
    expect(told).toEqual([]);
    jest.advanceTimersByTime(1500);
    ears.hear!("moment", [-20, 0, -40, []]);
    expect(told).toHaveLength(1);
  });

  test("one that finds out later that it cannot listen tries again, but not at once", () => {
    const { ears, hearing } = setUp();
    ears.playing = [BROWSER];
    hearing.isOn = true;
    ears.hear!("failed", undefined);
    expect(ears.hear).toBeNull();
    jest.advanceTimersByTime(20_000);
    expect(ears.asked).toBe(1);
    jest.advanceTimersByTime(20_000);
    expect(ears.asked).toBe(2);
  });

  test("whoever says no is not asked all the time", () => {
    const { ears, hearing } = setUp();
    Object.assign(ears, { isAllowed: false, playing: [BROWSER] });
    hearing.isOn = true;
    jest.advanceTimersByTime(20_000);
    expect(ears.asked).toBe(1);
  });
});
