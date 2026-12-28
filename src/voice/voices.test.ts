import { describe, expect, test } from "bun:test";

import { ANIMALS, bodyOf } from "../engine/animals";
import { newPet } from "../engine/newPet";
import { type Pet, chance } from "../engine/pet";
import { CALLS, type CallName } from "./calls";
import { RATE, voiced } from "./throat";
import { type Playing, Voices } from "./voices";
import { utteranceFor } from "./words";

const petOf = (kind: Pet["kind"]): Pet => newPet({ kind, x: 0, floor: 0, seed: 1, wool: { x: 30 } });

describe("which words are heard", () => {
  test("every animal has a call for what it says of itself", () => {
    const mute = ANIMALS.filter(({ id }) => !utteranceFor(id, bodyOf(petOf(id)).voice)).map(({ id }) => id);
    expect(mute).toEqual([]);
  });

  test("each of them sounds like what it is", () => {
    const calls = (kind: Pet["kind"], ...words: string[]): (CallName | undefined)[] => words.map((word) => utteranceFor(kind, word)?.call);
    expect(calls("black", "meow", "prrr", "prrrt", "hsss!", "ek-ek-ek")).toEqual(["meow", "purr", "trill", "hiss", "chatter"]);
    expect(calls("wolf", "awooooo", "aroooo", "woof!", "GRRR")).toEqual(["howl", "howl", "bark", "growl"]);
    expect(calls("lion", "ROAAAR!", "rawr?")).toEqual(["roar", "roar"]);
    expect(calls("elephant", "TOOOT!", "PRAAAH!")).toEqual(["trumpet", "trumpet"]);
    expect(calls("cow", "MOOOO!", "muh?!")).toEqual(["moo", "moo"]);
  });

  test("a capybara and a koala have voices of their own, and nobody else borrows them", () => {
    const calls = (kind: Pet["kind"], ...words: string[]): (CallName | undefined)[] => words.map((word) => utteranceFor(kind, word)?.call);
    expect(calls("capybara", "wheek", "prrrp", "wuf!", "aah", "prrr-rrrp")).toEqual(["whistle", "cluck", "boof", "sigh", "cluck"]);
    expect(calls("koala", "grrk", "GRRROONK!", "mmm", "eek!", "zzz", "munch")).toEqual(["grunt", "bellow", "coo", "peep", "snore", "crunch"]);
    expect(calls("red-panda", "wheek!")).toEqual(["squeal"]);
    expect(calls("ginger", "aah", "zzz")).toEqual([undefined, undefined]);
  });

  test("nobody reads words aloud", () => {
    for (const word of ["good day", "boo!", "tag!", "?!", "!", "...", "hmph", "ta-da!", "nope", "really?", "hehe", "thump", "♪", "hit", "maybe later", "3!"]) expect([word, utteranceFor("black", word)]).toEqual([word, null]);
  });
});

describe("how often they are heard", () => {
  interface Heard extends Playing {
    readonly call: CallName;
  }
  const setUp = (): { heard: Heard[]; voices: Voices } => {
    const heard: Heard[] = [];
    return { heard, voices: new Voices({ play: (call, how) => void heard.push({ call, ...how }) }, 1) };
  };
  const says = (pet: Pet, word: string): Pet => Object.assign(pet, { said: word });

  test("seldom, however much they say, and each word only once", () => {
    const { heard, voices } = setUp();
    const pets = [petOf("black"), petOf("cow"), petOf("pig")];
    for (let now = 0; now < 600; now++) voices.hear(pets.map((pet) => says(pet, bodyOf(pet).voice)), now, true, () => 0);
    expect(heard.length).toBeGreaterThan(20);
    expect(heard.length).toBeLessThan(600 / 14);
    expect(voices.hear(pets, 900, true, () => 0)).toBe(0);
  });

  test("not when it is off, and not later for what they said meanwhile", () => {
    const { heard, voices } = setUp();
    const cat = says(petOf("black"), "meow");
    voices.hear([cat], 1, false, () => 0);
    voices.hear([cat], 100, true, () => 0);
    expect(heard).toEqual([]);
  });

  test("never over music, or while somebody talks", () => {
    const { heard, voices } = setUp();
    const cat = petOf("black");
    cat.voice = { at: [0, 0, 0], left: 1 };
    voices.hear([says(cat, "MEOW!")], 1, true, () => 0);
    expect(heard).toEqual([]);
    cat.voice = null;
    expect(voices.hear([says(cat, "MEOW!")], 2, true, () => -0.5)).toBeGreaterThan(0.5);
    expect(heard).toMatchObject([{ call: "meow", loud: 1, side: -0.5 }]);
  });
});

describe("the throat", () => {
  const seeded = (seed: number) => {
    const by = { seed };
    return () => chance(by);
  };

  /** How often it goes through nothing, upwards, in a second. */
  const pitchOf = (sound: Float32Array): number => sound.reduce((count, sample, i) => count + (i && sound[i - 1]! < 0 && sample >= 0 ? 1 : 0), 0) / (sound.length / RATE);

  test("every call is whole: it begins and ends in silence, and is as loud as it may be", () => {
    for (const [name, call] of Object.entries(CALLS)) {
      const sound = voiced(call, seeded(3));
      const loudest = sound.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
      expect([name, sound.every(Number.isFinite), Math.abs(sound[0]!) < 0.01, Math.abs(sound.at(-1)!) < 0.01]).toEqual([name, true, true, true]);
      expect(loudest).toBeGreaterThan(0.8);
      expect(loudest).toBeLessThanOrEqual(1);
    }
  });

  test("a mouse is higher than a cat, and a cat than a cow", () => {
    const [squeak, meow, moo] = (["squeak", "meow", "moo"] as const).map((name) => pitchOf(voiced(CALLS[name], seeded(5))));
    expect(squeak!).toBeGreaterThan(meow! * 1.5);
    expect(meow!).toBeGreaterThan(moo! * 1.5);
  });

  test("no two calls are the same", () => {
    expect(voiced(CALLS.meow, seeded(1))).not.toEqual(voiced(CALLS.meow, seeded(2)));
  });
});
