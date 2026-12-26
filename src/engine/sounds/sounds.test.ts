import { describe, expect, test } from "bun:test";

import { bodyOf } from "../animals";
import { type Company, hear, lockIn, surprise } from "../company";
import { doesEver } from "../doings";
import type { ActionName, Pet } from "../pet";
import { CHEST, HEAD, HIP } from "../skeleton";
import { applyInput } from "../step";
import type { World } from "../surfaces";
import { DOCK, desk, dockFor, isDoing, run } from "../testing/desk";
import type { Vec } from "../vectors";
import { type Beat, REMINDS, SOUNDS, type SoundName, type Style, type Tune } from "./heard";
import { ROUTINES } from "./routines";

const STYLES: readonly Style[] = ["rock", "club", "soft", "plain"];
const LEFT: Vec = [60, 260, 0];
const RIGHT: Vec = [840, 260, 0];

/** Goes on for so long, the way the ears tell it: again and again. */
function lasts(company: Company, what: SoundName, seconds: number, { at = LEFT, beat = null as Beat | null, tune = null as Tune | null, world = desk, each = () => {} } = {}): void {
  for (let t = 0; t < seconds; t += REMINDS) {
    hear(company, { what, at, beat, tune }, world);
    run(company, world, REMINDS, each);
  }
}

const once = (company: Company, what: SoundName, at = LEFT): void => hear(company, { what, at, beat: null, tune: null }, desk);
/** Everything it does in so many seconds. */
function doings(company: Company, seconds: number): Map<Pet, Set<ActionName>> {
  const did = new Map(company.pets.map((pet) => [pet, new Set<ActionName>()]));
  run(company, desk, seconds, () => company.pets.forEach((pet) => pet.plan[0] && did.get(pet)!.add(pet.plan[0].do)));
  return did;
}
const LIVELY = { beat: { every: 0.5, next: 0.5 }, tune: { energy: 0.6, style: "plain" } } as const;
const ROUTINE_NAMES = Object.keys(ROUTINES) as (keyof typeof ROUTINES)[];
/** All that is only done to music, or because it began. */
const MUSICAL: ReadonlySet<ActionName> = new Set<ActionName>([...ROUTINE_NAMES, "dance", "statue", "nodAlong", "hark"]);
const isMusical = ({ plan }: Pet): boolean => plan[0] !== undefined && MUSICAL.has(plan[0].do);
const ALL = ["black", "corgi", "rabbit", "fox", "red-panda"] as const;

describe("pets hear", () => {
  test("music that begins while one has its toy in its mouth: it lets go of it, and dances", () => {
    for (const kind of ["ginger", "corgi"] as const) {
      const company = dockFor([kind]);
      const [pet] = company.pets as [Pet];
      pet.plan = [{ do: "take", t: 0 }, { do: "go", x: pet.x + 60, t: 0 }, { do: "putDown", t: 0 }];
      expect(run(company, desk, 12, () => pet.hasWool && isDoing(pet, "go"))).toBe(true);
      hear(company, { what: "music", at: LEFT, beat: null, tune: null }, desk);
      run(company, desk, 0.1);
      expect(pet.hasWool).toBe(false);
    }
  });

  test("they turn to where it comes from", () => {
    for (const [at, way] of [[LEFT, -1], [RIGHT, 1]] as const) {
      const company = dockFor(["ginger", "corgi"]);
      run(company, desk, 1);
      once(company, "start", at);
      expect(run(company, desk, 2, () => company.pets.every((pet) => isDoing(pet, "hark") && Math.sign(Math.cos(pet.yaw)) === way))).toBe(true);
    }
  });

  test("a bang makes all of them jump, and then each does what it is like", () => {
    const company = dockFor(["black", "shiba", "persian"]);
    run(company, desk, 1);
    once(company, "fright");
    const jumped = new Set<Pet>();
    run(company, desk, 1, () => company.pets.forEach((pet) => isDoing(pet, "flinch") && jumped.add(pet)));
    expect(jumped.size).toBe(3);
    const [black, shiba, persian] = company.pets as [Pet, Pet, Pet];
    const from = persian.x;
    const did = doings(company, 6);
    expect(did.get(black)!.has("spook")).toBe(true);
    expect(did.get(shiba)!.has("spook")).toBe(true);
    expect(did.get(persian)!.has("cower") || did.get(persian)!.has("coverEyes")).toBe(true);
    // Away from it: it comes from the left.
    expect(persian.x).toBeGreaterThan(from + 20);
  });

  test("a horror film: they huddle, tremble and hide their eyes, and shake it off when it is over", () => {
    const company = dockFor(ALL);
    run(company, desk, 1);
    const did = new Set<ActionName>();
    lasts(company, "horror", 25, { each: () => company.pets.forEach(({ plan }) => plan[0] && did.add(plan[0].do)) });
    expect([...did]).toEqual(expect.arrayContaining(["cower", "coverEyes"]));
    expect(company.meetings).toHaveLength(0);
    const xs = company.pets.filter(({ kind }) => kind !== "black").map(({ x }) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(150);
    const shaken = new Set<Pet>();
    run(company, desk, 6, () => company.pets.forEach((pet) => isDoing(pet, "shakeOff") && shaken.add(pet)));
    expect(shaken.size).toBeGreaterThan(2);
    expect(company.hearing.horror).toBeNull();
    const after = doings(company, 20);
    for (const names of after.values()) expect(names.has("cower") || names.has("coverEyes")).toBe(false);
  });

  test("they dance on the beat, and stop when the music does", () => {
    const company = dockFor(["corgi", "tuxedo"]);
    run(company, desk, 1);
    // Every word of it comes a second after the last one, 0.2 s after a beat.
    const beat: Beat = { every: 0.5, next: 0.3 };
    lasts(company, "music", 6, { beat });
    for (const pet of company.pets) expect(isMusical(pet)).toBe(true);
    for (const { music } of company.pets) expect(music!.beats % 1).toBeCloseTo(0.4, 1);
    run(company, desk, 4);
    for (const pet of company.pets) {
      expect(pet.music).toBeNull();
      expect(isDoing(pet, "dance")).toBe(false);
    }
  });

  test("the more there is in a song, the more they move, from one part of it to the next", () => {
    const company = dockFor(["corgi"]);
    const [pet] = company.pets as [Pet];
    run(company, desk, 1);
    const movesTo = (energy: number): number => {
      const tune: Tune = { energy, style: "rock" };
      lasts(company, "music", 4, { beat: { every: 0.5, next: 0.5 }, tune });
      pet.plan = [{ do: "dance", for: 30, t: 0.1, way: 0 }];
      let [far, before] = [0, pet.joints[HEAD]!];
      lasts(company, "music", 8, { beat: { every: 0.5, next: 0.5 }, tune, each: () => {
        far += Math.abs(pet.joints[HEAD]![1] - before[1]);
        before = pet.joints[HEAD]!;
      } });
      return far;
    };
    const [verse, chorus] = [movesTo(0.35), movesTo(0.95)];
    expect(chorus).toBeGreaterThan(verse * 1.6);
    expect(movesTo(0.35)).toBeLessThan(chorus / 1.6);
  });

  test("to a loud guitar the whole head goes, and to a quiet one it only nods, jumps or not", () => {
    const swingsTo = (energy: number): number => {
      const company = dockFor(["corgi"]);
      const [pet] = company.pets as [Pet];
      const pitches: number[] = [];
      const music = { beat: { every: 0.5, next: 0.5 }, tune: { energy, style: "rock" } as Tune };
      lasts(company, "music", 2, music);
      pet.plan = [{ do: "dance", for: 30, t: 0.1, way: 3 }];
      lasts(company, "music", 2, music);
      lasts(company, "music", 4, { ...music, each: () => pet.inAir || pitches.push(pet.head.pitch.at) });
      return Math.max(...pitches) - Math.min(...pitches);
    };
    expect(swingsTo(0.95)).toBeGreaterThan(swingsTo(0.35) * 2);
  });

  test("the chorus has all of them up again", () => {
    const company = dockFor(["corgi", "tuxedo"]);
    run(company, desk, 1);
    const plays = (energy: number, seconds: number, each = () => {}): void => lasts(company, "music", seconds, { beat: { every: 0.5, next: 0.5 }, tune: { energy, style: "plain" }, each });
    plays(0.4, 3);
    for (const pet of company.pets) pet.plan = [{ do: "rest", for: 60, t: 0 }];
    plays(0.45, 4);
    for (const pet of company.pets) expect(isDoing(pet, "rest")).toBe(true);
    plays(0.85, 4);
    for (const pet of company.pets) expect(isMusical(pet)).toBe(true);
  });

  test("however they dance, all day long, nobody does it on two legs or says it with notes", () => {
    for (const kind of ["tuxedo", "corgi", "rabbit"] as const) for (const style of STYLES) for (const energy of [0.2, 0.6, 1]) for (const way of [0, 1, 2]) {
      const company = dockFor([kind]);
      const [pet] = company.pets as [Pet];
      pet.plan = [{ do: "rest", for: 9, t: 0 }];
      run(company, desk, 1);
      hear(company, { what: "music", at: LEFT, beat: null, tune: { energy, style } }, desk);
      pet.plan = [{ do: "dance", way, for: 6, t: 0 }];
      lasts(company, "music", 5, { tune: { energy, style }, each: () => {
        expect(pet.joints[CHEST]![1] - pet.joints[HIP]![1]).toBeLessThan(bodyOf(pet).spine * 0.75);
        expect(pet.puffs).toHaveLength(0);
      } });
      expect(isDoing(pet, "dance")).toBe(true);
    }
  });

  test("one that does something else nods along with the beat", () => {
    const company = dockFor(["corgi"]);
    const [pet] = company.pets as [Pet];
    run(company, desk, 1);
    const nodsFor = (beat: Beat | null): number => {
      if (beat) hear(company, { what: "music", at: LEFT, beat, tune: null }, desk);
      company.hearing.danceAt = Infinity;
      pet.plan = [{ do: "rest", pose: "sit", for: 60, t: 0.1, glance: { x: 0, y: 14, z: 80, isBeside: true }, glanceAt: 99 }];
      run(company, desk, 0.7);
      const seen: number[] = [];
      run(company, desk, 1.5, () => void seen.push(pet.head.pitch.at));
      return Math.max(...seen) - Math.min(...seen);
    };
    expect(nodsFor(null)).toBeLessThan(0.03);
    expect(nodsFor({ every: 0.5, next: 0.5 })).toBeGreaterThan(0.12);
  });

  test("when the beat drops all of them are off the floor, and then dance the same dance", () => {
    const company = dockFor(["corgi", "tuxedo", "fox"]);
    run(company, desk, 1);
    lasts(company, "music", 4, { beat: { every: 0.5, next: 0.5 } });
    once(company, "drop");
    const jumped = new Set<Pet>();
    const danced = new Set<Pet>();
    lasts(company, "music", 4, { beat: { every: 0.5, next: 0.5 }, each: () => company.pets.forEach((pet) => { if (pet.inAir) jumped.add(pet); if (isDoing(pet, "dance")) danced.add(pet); }) });
    expect([jumped.size, danced.size]).toEqual([3, 3]);
    expect(new Set([...danced].map(({ plan }) => plan[0]!.way)).size).toBe(1);
  });

  test("they watch whoever talks, one of them answers in a pause, and nobody goes on when it is over", () => {
    const company = dockFor(["corgi", "siamese", "tuxedo", "rabbit"]);
    run(company, desk, 1);
    lasts(company, "talk", 4, { at: RIGHT });
    const watching = company.pets.filter((pet) => isDoing(pet, "watch"));
    expect(watching.length).toBeGreaterThan(1);
    for (const pet of watching) expect(Math.cos(pet.yaw)).toBeGreaterThan(0);
    once(company, "pause", RIGHT);
    expect(company.pets.filter((pet) => isDoing(pet, "reply"))).toHaveLength(1);
    run(company, desk, 1.5);
    run(company, desk, 5);
    for (const pet of company.pets) expect(isDoing(pet, "watch")).toBe(false);
  });

  test("a dog comes when somebody whistles, and a cat does not", () => {
    const company = dockFor(["black", "corgi"]);
    const [cat, dog] = company.pets as [Pet, Pet];
    run(company, desk, 1);
    const [catWas, dogWas] = [cat.x, dog.x];
    once(company, "whistle", [600, 260, 0]);
    run(company, desk, 3);
    expect(dog.x).toBeGreaterThan(dogWas + 60);
    expect(Math.abs(cat.x - catWas)).toBeLessThan(15);
  });

  test("while there is music it comes first: hardly anybody does anything else, and no game begins", () => {
    const company = dockFor(["fox", "calico", "horse", "corgi"], 5);
    let [musical, all] = [0, 0];
    lasts(company, "music", 150, { ...LIVELY, each: () => {
      expect(company.meetings).toHaveLength(0);
      for (const pet of company.pets) { all++; musical += Number(isMusical(pet)); }
    } });
    expect(musical / all).toBeGreaterThan(0.85);
  }, 60_000);

  test("nobody does one and the same thing to it all the time, and everybody has something of its own", () => {
    for (const kind of ["ginger", "wolf", "elephant", "giraffe", "rabbit", "zebra"] as const) {
      const company = dockFor([kind], 3);
      const [pet] = company.pets as [Pet];
      const did: ActionName[] = [];
      lasts(company, "music", 150, { ...LIVELY, each: () => { const now = pet.plan[0]?.do; if (now && now !== did.at(-1)) did.push(now); } });
      expect(new Set(did.filter((name) => MUSICAL.has(name))).size).toBeGreaterThan(5);
      for (const name of new Set(did)) expect(did.filter((one) => one === name).length).toBeLessThan(did.length / 2);
    }
  }, 60_000);

  test("an animal leaves out what it would never do, also when all of them do it", () => {
    const company = dockFor(["elephant", "rabbit", "cow"], 2);
    const did = new Map(company.pets.map((pet) => [pet.kind, new Set<ActionName>()]));
    lasts(company, "music", 200, { ...LIVELY, each: () => company.pets.forEach(({ kind, plan }) => plan[0] && did.get(kind)!.add(plan[0].do)) });
    for (const name of ["pogo", "drum"] as const) expect(did.get("elephant")!.has(name)).toBe(false);
    expect(did.get("cow")!.has("pogo")).toBe(false);
    expect(did.get("rabbit")!.has("sing")).toBe(false);
  }, 60_000);

  test("whatever they do to music, nobody stands on two legs, sinks into the floor, or leaves what it stands on", () => {
    for (const kind of ["tuxedo", "wolf", "lion", "giraffe", "elephant", "rat", "panda", "pig", "horse"] as const) for (const name of ROUTINE_NAMES) {
      const company = dockFor([kind]);
      const [pet] = company.pets as [Pet];
      run(company, desk, 1);
      company.hearing.danceAt = Infinity;
      hear(company, { what: "music", at: LEFT, ...LIVELY }, desk);
      company.hearing.danceAt = Infinity;
      pet.plan = [{ do: name, t: 0 }];
      let up = 0;
      lasts(company, "music", 5, { ...LIVELY, each: () => {
        if (!isDoing(pet, name)) return;
        const isRearing = !pet.inAir && [0, 1].every((leg) => pet.legs[leg]!.at[1] > pet.floor + 6 * pet.size);
        up = isRearing ? up + 1 : 0;
        expect(up).toBeLessThan(60);
        expect(Math.abs(pet.floor - DOCK.y)).toBeLessThan(1);
        expect(pet.x > DOCK.from && pet.x < DOCK.to).toBe(true);
        expect(pet.puffs.some(({ says }) => /[♪♫♥]/u.test(says))).toBe(false);
      } });
    }
  }, 60_000);

  test("one paw is down again before the other one goes up: nobody sinks to the floor at every step", () => {
    for (const kind of ["black", "wolf", "horse", "giraffe", "elephant"] as const) for (const step of [{ do: "dance", way: 1 }, { do: "stomp" }, ...(doesEver({ kind }, "drum") ? [{ do: "drum" } as const] : [])] as const) {
      const company = dockFor([kind]);
      const [pet] = company.pets as [Pet];
      run(company, desk, 1);
      hear(company, { what: "music", at: LEFT, ...LIVELY }, desk);
      company.hearing.danceAt = Infinity;
      pet.plan = [{ ...step, for: 9, t: 0 }];
      const heights: number[] = [];
      lasts(company, "music", 3, { ...LIVELY, each: () => { if (pet.plan[0]!.t > 0.8 && !pet.inAir) heights.push(pet.joints[CHEST]![1] / pet.size); } });
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(3);
    }
  });

  test("to a quiet song they rock, hum and lie there, and nobody jumps", () => {
    const company = dockFor(["ginger", "corgi"]);
    const did = new Set<ActionName>();
    lasts(company, "calmMusic", 120, { tune: { energy: 0.15, style: "soft" }, each: () => company.pets.forEach(({ plan }) => plan[0] && did.add(plan[0].do)) });
    expect(did.has("listenIn")).toBe(true);
    for (const name of ["pogo", "stomp", "drum"] as const) expect(did.has(name)).toBe(false);
  }, 60_000);

  test("dogs bark back at a dog, and howl along with a siren", () => {
    const company = dockFor(["corgi", "ginger"]);
    const [corgi, ginger] = company.pets as [Pet, Pet];
    run(company, desk, 1);
    once(company, "dog");
    const did = doings(company, 4);
    expect(did.get(corgi)!.has("guard")).toBe(true);
    expect(did.get(ginger)!.has("spook")).toBe(true);
    run(company, desk, 8);
    once(company, "howl");
    const next = doings(company, 5);
    expect(next.get(corgi)!.has("howl")).toBe(true);
    expect(next.get(ginger)!.has("howl")).toBe(false);
  });

  test("the same sound again and again is soon no news", () => {
    const company = dockFor(["corgi"]);
    run(company, desk, 1);
    let turned = 0;
    for (let i = 0; i < 40; i++) {
      once(company, "start");
      turned += Number(company.pets[0]!.plan.some(({ do: what }) => what === "hark"));
      run(company, desk, 3);
    }
    expect(turned).toBeGreaterThan(1);
    expect(turned).toBeLessThan(6);
  });

  test("they hear it in the middle of a game as well, all of them", () => {
    for (const what of ["fright", "start"] as const) {
      const company = dockFor(ALL);
      expect(run(company, desk, 120, () => company.meetings.some(({ cast }) => cast.length > 2))).toBe(true);
      const playing = company.meetings.flatMap(({ cast }) => cast).filter(({ inAir }) => !inAir);
      once(company, what);
      for (const { plan } of playing) expect(plan.some(({ do: does }) => does === (what === "fright" ? "flinch" : "hark"))).toBe(true);
      // And no new game comes in between.
      run(company, desk, 4, () => expect(company.meetings).toHaveLength(0));
    }
  });

  test("a quiet sound wakes nobody, and a bang does", () => {
    const company = dockFor(["persian"]);
    const [pet] = company.pets as [Pet];
    run(company, desk, 1);
    pet.plan = [{ do: "rest", pose: "sleep", eyes: 0, for: 60, t: 1 }];
    once(company, "start");
    expect(isDoing(pet, "rest")).toBe(true);
    once(company, "fright");
    expect(isDoing(pet, "flinch")).toBe(true);
  });

  test("not in a tornado, not while you hold one, and not the one that calls you", () => {
    const company = dockFor(["black", "corgi", "fox"]);
    const [held, calling, other] = company.pets as [Pet, Pet, Pet];
    run(company, desk, 1);
    applyInput(held, { kind: "grab", what: "pet", x: held.x, y: DOCK.y + 12 }, desk);
    applyInput(calling, { kind: "mood", mood: "calling" }, desk);
    run(company, desk, 1);
    once(company, "fright");
    expect(other.plan.some(({ do: what }) => what === "flinch")).toBe(true);
    for (const pet of [held, calling]) expect(pet.plan.some(({ do: what }) => what === "flinch")).toBe(false);
    const stormy = dockFor(["black", "corgi"]);
    run(stormy, desk, 1);
    surprise(stormy, desk, "tornado");
    once(stormy, "horror");
    expect(stormy.hearing.horror).toBeNull();
  });

  test("whatever they hear, in the cage too, nobody is stuck, gets lost or walks through a wall", () => {
    for (const isLocked of [false, true]) {
      const company = dockFor(ALL, 11);
      run(company, desk, 1);
      if (isLocked) {
        lockIn(company, desk);
        expect(run(company, desk, 45, () => company.cage?.part === "shut")).toBe(true);
      }
      let longest = 0;
      SOUNDS.forEach((what, i) => lasts(company, what, 6, { at: i % 2 ? LEFT : RIGHT, each: () => { longest = Math.max(longest, ...company.pets.map(({ plan }) => plan[0]?.t ?? 0)); } }));
      expect(longest).toBeLessThan(25);
      for (const pet of company.pets) {
        expect(pet.x).toBeGreaterThan(0);
        expect(pet.x).toBeLessThan(desk.right);
        if (company.cage) expect(Math.abs(pet.x - company.cage.x)).toBeLessThan(company.cage.wide / 2);
        expect(pet.joints.flat().every(Number.isFinite)).toBe(true);
      }
    }
  }, 60_000);

  test("one that follows your pointer hears nothing", () => {
    const floor: World = { left: 0, right: 800, top: Infinity, depth: 600, surfaces: [{ id: "floor", from: 0, to: 800, y: 0 }] };
    const company = dockFor(["black"]);
    hear(company, { what: "fright", at: LEFT, beat: null, tune: null }, floor);
    expect(company.pets[0]!.plan).toEqual([]);
  });
});
