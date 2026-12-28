import { describe, expect, test } from "bun:test";

import { ANIMALS, type PetKind, bodyOf } from "./animals";
import { doesEver } from "./doings";
import { familyOf, isCat } from "./families";
import { NATURES } from "./nature";
import type { IdeaName } from "./nature";
import type { ActionName, Pet } from "./pet";
import { borrowToy } from "./sharing";
import { CHEST, HIP, LEG, STEP } from "./skeleton";
import { DOCK, desk, dockFor, headOf, petAt, run as live, throwIt } from "./testing/desk";
import { applyInput, stepPet } from "./step";
import { colourToys, toyOf } from "./toys";
import { woolSize } from "./thread";
import { minus, size } from "./vectors";
import type { World } from "./surfaces";

const KINDS = ANIMALS.map(({ id }) => id);
const FIELD: World = { left: 0, right: 6000, top: 900, depth: 0, surfaces: [{ id: "screen", from: 0, to: 6000, y: 0 }] };

function run(pet: Pet, world: World, seconds: number, each: (t: number) => void = () => {}): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepPet(pet, world);
    each(i * STEP);
  }
}

describe("toys", () => {
  test("wool is for cats, large and small. A dog has a ball, and nobody else has either", () => {
    for (const kind of KINDS) expect({ kind, toy: petAt(kind, 400).wool.is }).toEqual({ kind, toy: isCat({ kind }) ? "wool" : familyOf({ kind }) === "dog" ? "ball" : null });
  });

  test("whoever has none never goes for one", () => {
    const PLAYS: ReadonlySet<ActionName> = new Set(["play", "stalk", "take", "putDown", "juggle"]);
    for (const kind of KINDS.filter((id) => !toyOf({ kind: id }))) {
      const pet = petAt(kind, 440);
      const did = new Set<ActionName>();
      run(pet, desk, 60, () => pet.plan[0] && did.add(pet.plan[0].do));
      expect({ kind, plays: [...did].filter((name) => PLAYS.has(name)) }).toEqual({ kind, plays: [] });
    }
  });

  test("a dog brings its ball back to where it was", () => {
    const pet = petAt("corgi", 440);
    pet.plan = [{ do: "take", t: 0 }, { do: "go", x: 380, pace: "trot", t: 0 }, { do: "putDown", t: 0 }, { do: "rest", for: 9, t: 0 }];
    run(pet, desk, 5);
    expect(Math.abs(pet.wool.x - 380)).toBeLessThan(45);
  });

  test("any cat plays with the wool of any other, and that stays as large and as blue as it was", () => {
    const company = dockFor(["black", "tiger"]);
    live(company, desk, 1);
    colourToys(company.pets);
    const sizeOfWool = ({ wool, size: large }: Pet): number => woolSize(wool) * large;
    const [black, tiger] = company.pets as [Pet, Pet];
    const before = [sizeOfWool(black), black.wool.ink, sizeOfWool(tiger), tiger.wool.ink];
    borrowToy(company.pets, { seed: 1 }, desk);
    expect([sizeOfWool(tiger), tiger.wool.ink, sizeOfWool(black), black.wool.ink]).toEqual(before.map((one) => expect.closeTo(one!, 5)));
    expect(company.pets.map(({ plan }) => plan[0]!.do).sort()).toEqual(["hark", "play"]);
  });

  test("they do so by themselves, and a dog's ball is left to the dog", () => {
    const company = dockFor(["black", "ginger", "corgi"]);
    const [black, ginger, corgi] = company.pets as [Pet, Pet, Pet];
    const own = black.wool;
    company.borrowAt = 5;
    expect(live(company, desk, 240, () => ginger.wool === own)).toBe(true);
    expect(corgi.wool.is).toBe("ball");
  });
});

/** Everything that is done in an own way by somebody. */
const MANNERS: readonly ActionName[] = ["spook", "flinch", "cheer", "mope", "groom", "stretch", "lookOut", "hello", "scratch", "cower", "coverEyes", "rattle", "browse", "chewCud"];

describe("manners", () => {
  test.each(KINDS)("%s: all of it comes to an end, on the Dock and in one piece, and nothing is too fast to follow", (kind) => {
    for (const name of MANNERS) {
      const pet = petAt(kind, 300);
      pet.plan = [{ do: name, t: 0 }, { do: "rest", for: 99, t: 0 }];
      let [last, fastest, endsAt] = [pet.joints, 0, Infinity];
      run(pet, desk, 14, (t) => {
        fastest = Math.max(fastest, ...pet.joints.map((joint, i) => size(minus(joint, last[i]!)) / pet.size));
        last = pet.joints;
        if (pet.plan[0]?.do === "rest") endsAt = Math.min(endsAt, t);
      });
      expect({ name, ends: endsAt < 13, isCalm: fastest < 6, stays: Math.round(pet.floor) }).toEqual({ name, ends: true, isCalm: true, stays: DOCK.y });
    }
  });

  test("no two families take fright in the same way, and only a cat makes itself large and hisses", () => {
    const wayOf = (kind: PetKind): string => {
      const pet = petAt(kind, 440);
      pet.plan = [{ do: "spook", t: 0 }, { do: "rest", for: 99, t: 0 }];
      const said: string[] = [];
      run(pet, desk, 10, () => { for (const { says } of pet.puffs) if (says !== "dust" && said.at(-1) !== says && !said.includes(says)) said.push(says); });
      return `${said.join(" ")} ${Math.sign(Math.round((pet.x - 440) / 20))}`;
    };
    const ways = new Map(KINDS.map((kind) => [kind, wayOf(kind)]));
    for (const kind of KINDS) expect({ kind, hisses: ways.get(kind)!.includes("hsss") }).toEqual({ kind, hisses: familyOf({ kind }) === "cat" });
    // One of each: dogs bark alike, and so do cats.
    const each = [...new Map(KINDS.map((kind) => [familyOf({ kind }), ways.get(kind)!])).values()];
    expect(new Set(each).size).toBe(each.length);
  });

  test("nobody thinks of liking something that it never does", () => {
    for (const kind of KINDS) {
      const never = (Object.keys(NATURES[kind].likes) as IdeaName[]).filter((idea) => !doesEver({ kind }, idea));
      expect({ kind, never }).toEqual({ kind, never: [] });
    }
  });
});

describe("landing", () => {
  const LONG: World = { ...FIELD, right: 9000, surfaces: [{ id: "dock", from: 0, to: 9000, y: DOCK.y, isHome: true }] };

  /** However hard it was thrown, it has run that off by then, in seconds after its paws are down. */
  const STANDS_AFTER = 2;

  test.each(KINDS)("%s: thrown, it soon stands, and does not go on like on ice", (kind) => {
    for (const [vx, vy] of [[0, 0], [300, 250], [600, 200], [800, 0]] as const) {
      const company = dockFor([kind]);
      const [pet] = company.pets as [Pet];
      live(company, LONG, 0.5);
      throwIt(company, pet, "pet", vx, vy);
      const isDown = (): boolean => !pet.loose;
      expect(live(company, LONG, 4, isDown)).toBe(true);
      const isStanding = (): boolean => !pet.inAir && Math.abs(pet.vx) < 5;
      expect({ vx, vy, stands: live(company, LONG, STANDS_AFTER, isStanding) }).toEqual({ vx, vy, stands: true });
    }
  });
});

/** How steep its back is, chest up, in degrees. */
const steepnessOf = ({ joints }: Pet): number => {
  const back = minus(joints[CHEST]!, joints[HIP]!);
  return (Math.asin(back[1] / size(back)) * 180) / Math.PI;
};
const longerThanItsBack = (pet: Pet): number => size(minus(pet.joints[CHEST]!, pet.joints[HIP]!)) / bodyOf(pet).spine;

describe("on two legs", () => {
  const NEVER = ["giraffe", "elephant", "cow", "sheep", "pig", "capybara", "tortoise", "gecko", "strider", "thala-lizard", "thala-glider", "oren-elder", "quiet"] as const;
  const RISES: readonly ActionName[] = ["prance", "armsUp", "nibble", "washFace", "lookOut", "rattle", "jump", "flinch", "cheer", "dance", "hello", "spook"];

  test.each(NEVER)("%s: never, whatever it does", (kind) => {
    for (const name of RISES) {
      const pet = petAt(kind, 300);
      pet.plan = [{ do: name, t: 0 }, { do: "rest", for: 99, t: 0 }];
      let steepest = 0;
      run(pet, desk, 7, () => { steepest = Math.max(steepest, steepnessOf(pet)); });
      expect({ name, isUpright: steepest > 45 }).toEqual({ name, isUpright: false });
    }
  });

  test.each([...NEVER, "horse", "zebra"] as const)("%s: in your hand its hips hang behind it, not under it as if it stood on two legs, and a cat hangs like a kitten", (kind) => {
    const held = (who: PetKind): Pet => {
      const pet = petAt(who, 440);
      const [x, y] = headOf(pet);
      applyInput(pet, { kind: "grab", what: "pet", x, y }, desk);
      applyInput(pet, { kind: "move", x, y: y + 150 }, desk);
      run(pet, desk, 2);
      return pet;
    };
    const steepness = steepnessOf(held(kind));
    expect(steepness).toBeGreaterThan(25);
    expect(steepness).toBeLessThan(55);
    expect(steepnessOf(held("black"))).toBeGreaterThan(60);
  });

  test.each(["horse", "zebra", "black"] as const)("%s: goes up and comes down again without being pulled long", (kind) => {
    const pet = petAt(kind, 440);
    pet.plan = [{ do: "prance", t: 0 }, { do: "rest", for: 99, t: 0 }];
    let [steepest, longest] = [0, 0];
    run(pet, desk, 5, () => { [steepest, longest] = [Math.max(steepest, steepnessOf(pet)), Math.max(longest, longerThanItsBack(pet))]; });
    expect(steepest).toBeGreaterThan(55);
    expect(longest).toBeLessThan(1.1);
  });
});

describe("the way they stand and walk", () => {
  /** How far the middle joint of a leg is in front of the line from its top to its foot, in its own cm. */
  const bendOf = (pet: Pet, leg: number, joint: number): number => {
    const { first } = LEG[leg]!;
    const [top, middle, foot] = [pet.joints[first]!, pet.joints[first + joint]!, pet.joints[first + 3]!];
    const part = (top[1] - middle[1]) / (top[1] - foot[1]);
    return ((middle[0] - (top[0] + (foot[0] - top[0]) * part)) * Math.sign(Math.cos(pet.yaw))) / pet.size;
  };
  const standing = (kind: PetKind): Pet => {
    const pet = petAt(kind, 400);
    pet.plan = [{ do: "rest", for: 99, t: 0 }];
    run(pet, desk, 1.5);
    return pet;
  };

  test("a horse has its hock behind it, and a cat its knee in front", () => {
    for (const kind of ["horse", "zebra", "cow", "giraffe"] as const) expect(bendOf(standing(kind), 2, 1)).toBeLessThan(-0.4);
    expect(bendOf(standing("black"), 2, 1)).toBeGreaterThan(0.4);
  });

  test("an elephant stands on columns", () => {
    const pet = standing("elephant");
    for (const leg of [0, 1, 2, 3]) expect(Math.abs(bendOf(pet, leg, 1))).toBeLessThan(0.8);
  });

  test("a giraffe's shoulders are higher than its hips, and the others stand level", () => {
    const slopeOf = (pet: Pet): number => (pet.joints[CHEST]![1] - pet.joints[HIP]![1]) / (bodyOf(pet).spine);
    expect(slopeOf(standing("giraffe"))).toBeGreaterThan(0.15);
    expect(Math.abs(slopeOf(standing("horse")))).toBeLessThan(0.12);
  });

  const walking = (kind: PetKind, pace: "walk" | "trot" | "run", each: (pet: Pet) => void): void => {
    const pet = petAt(kind, 300, 3, FIELD);
    pet.floor = 0;
    pet.plan = [{ do: "go", x: 5800, pace, t: 0 }];
    run(pet, FIELD, 6, (t) => { if (t > 2) each(pet); });
  };

  test("an elephant always has a foot on the floor, however much of a hurry it is in", () => {
    for (const pace of ["walk", "trot", "run"] as const) {
      let isUp = false;
      walking("elephant", pace, ({ legs }) => { isUp ||= legs.every(({ mode }) => mode !== "down"); });
      expect({ pace, isUp }).toEqual({ pace, isUp: false });
    }
  });

  test("a giraffe walks with both legs of a side together, and a horse does not", () => {
    /** How often the two feet on one side do the same. */
    const together = (kind: PetKind): number => {
      let [same, all] = [0, 0];
      walking(kind, "walk", ({ legs }) => {
        for (const side of [0, 1]) {
          all += 1;
          if ((legs[side]!.mode === "down") === (legs[side + 2]!.mode === "down")) same += 1;
        }
      });
      return same / all;
    };
    expect(together("giraffe")).toBeGreaterThan(together("horse") + 0.2);
  });
});
