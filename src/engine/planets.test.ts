import { describe, expect, test } from "bun:test";

import { type PetKind, bodyOf } from "./animals";
import { type Company, newCompany, stepCompany } from "./company";
import { newPet } from "./newPet";
import type { Pet, Plan } from "./pet";
import { HEAD, STEP } from "./skeleton";
import { applyInput, stepPet } from "./step";
import type { World } from "./surfaces";
import { SCENES } from "./scenes";
import { minus, size } from "./vectors";

const ROOM: World = { left: 0, right: 1400, top: 700, depth: 0, surfaces: [{ id: "screen", from: 0, to: 1400, y: 0 }] };
const petAt = (kind: PetKind, x: number): Pet => newPet({ kind, x, floor: 0, seed: 7, wool: { x: 1300 } });
const plan = (pet: Pet, ...plans: Plan[]): void => { pet.plan = [...plans, { do: "rest" as const, for: 99 }].map((one) => ({ ...one, t: 0 })); };

describe("a neck like a periscope", () => {
  test("goes up and comes down again, while all four feet stay where they are", () => {
    const pet = petAt("thala-lizard", 400);
    plan(pet, { do: "crane" });
    const stands = pet.joints[HEAD]![1];
    let [highest, moved] = [0, 0];
    const feet = pet.legs.map(({ at }) => at);
    for (let i = 0; i < 9 / STEP; i++) {
      stepPet(pet, ROOM);
      highest = Math.max(highest, pet.joints[HEAD]![1]);
      moved = Math.max(moved, pet.hip.y);
    }
    expect(highest).toBeGreaterThan(stands * 2);
    expect(moved).toBeLessThan(bodyOf(pet).lowest * 2.5);
    expect(pet.joints[HEAD]![1]).toBeLessThan(stands * 1.3);
    expect(Math.max(...pet.legs.map(({ at }, i) => size(minus(at, feet[i]!))))).toBeLessThan(4);
  });
});

describe("wings that only sail", () => {
  /** Lets go of it up there, and says how long it takes to stand and how fast it ever fell, in its own cm a second. */
  function dropped(kind: PetKind): { seconds: number; fastest: number; open: number } {
    const pet = petAt(kind, 700);
    const [x, y] = pet.joints[HEAD]!;
    applyInput(pet, { kind: "grab", what: "pet", x, y }, ROOM);
    for (let i = 0; i < 1.5 / STEP; i++) {
      applyInput(pet, { kind: "move", x, y: 420 }, ROOM);
      stepPet(pet, ROOM);
    }
    applyInput(pet, { kind: "drop" }, ROOM);
    let [seconds, fastest, open] = [0, 0, 0];
    for (; pet.loose && seconds < 12; seconds += STEP) {
      const before = pet.joints[HEAD]![1];
      stepPet(pet, ROOM);
      fastest = Math.max(fastest, (before - pet.joints[HEAD]![1]) / STEP / pet.size);
      open = Math.max(open, pet.wings.at);
    }
    return { seconds, fastest, open };
  }

  test("thrown or dropped, it opens them and comes down slowly, and a cat does not", () => {
    const [glider, cat] = [dropped("thala-glider"), dropped("black")];
    expect(glider.open).toBeGreaterThan(0.9);
    expect(glider.seconds).toBeGreaterThan(cat.seconds * 2.5);
    expect(glider.seconds).toBeLessThan(8);
    expect(cat.open).toBe(0);
  });

  test("a jump on wings lands where it was meant to, and they are folded again after it", () => {
    const pet = petAt("thala-glider", 500);
    plan(pet, { do: "jump", x: 560, high: 58 });
    let flies = 0;
    for (let i = 0; i < 6 / STEP; i++) {
      stepPet(pet, ROOM);
      if (pet.inAir) flies += STEP;
    }
    expect(Math.abs(pet.x - 560)).toBeLessThan(4);
    expect(flies).toBeGreaterThan(0.75);
    expect(pet.wings.at).toBeLessThan(0.05);
  });
});

describe("a ride", () => {
  function together(host: PetKind): { company: Company; rider: Pet; host: Pet } {
    const [rider, other] = [petAt("thala-glider", 500), petAt(host, 640)];
    const company = newCompany([rider, other]);
    Object.assign(company, { surpriseAt: Infinity, rideAt: 0.5 });
    for (const pet of company.pets) Object.assign(pet, { storyAt: Infinity });
    // Nobody says hello first.
    company.aloneUntil.set(rider, Infinity).set(other, Infinity);
    plan(other, { do: "rest", for: 2 });
    plan(rider);
    return { company, rider, host: other };
  }
  const go = (company: Company, seconds: number, each: () => void = () => {}): void => {
    for (let i = 0; i < seconds / STEP; i++) {
      stepCompany(company, ROOM);
      each();
    }
  };
  const isUp = ({ perch }: Company): boolean => perch?.part === "sits";

  test.each(["strider", "cow", "giraffe", "black"] as const)("it gets onto a %s by itself, and is carried along when that one walks", (kind) => {
    const { company, rider, host } = together(kind);
    go(company, 6);
    expect(isUp(company)).toBe(true);
    const [gap, from] = [rider.x - host.x, host.x];
    plan(host, { do: "go", x: host.x + 90 });
    let [farthest, fastest, last] = [0, 0, rider.joints];
    go(company, 5, () => {
      if (!isUp(company)) return;
      farthest = Math.max(farthest, Math.abs(rider.x - host.x - gap));
      fastest = Math.max(fastest, ...rider.joints.map((joint, i) => size(minus(joint, last[i]!))));
      last = rider.joints;
    });
    expect(isUp(company)).toBe(true);
    expect(host.x - from).toBeGreaterThan(40);
    expect(farthest).toBeLessThan(26);
    expect(fastest).toBeLessThan(4);
  });

  test("when its seat is lifted away it sails down to the floor, and both go their own ways", () => {
    const { company, rider, host } = together("cow");
    go(company, 6);
    const [x, y] = host.joints[HEAD]!;
    applyInput(host, { kind: "grab", what: "pet", x, y }, ROOM);
    applyInput(host, { kind: "move", x, y: y + 150 }, ROOM);
    go(company, 0.1);
    expect(rider.inAir).toBe(true);
    go(company, 4);
    expect({ floor: rider.floor, inAir: rider.inAir, perch: company.perch, isPerched: rider.isPerched || host.isPerched }).toEqual({ floor: 0, inAir: false, perch: null, isPerched: false });
    expect(Math.abs(rider.z - rider.lane)).toBeLessThan(0.2);
  });

  test("after a while it hops off by itself", () => {
    const { company, rider } = together("strider");
    go(company, 60);
    expect(rider.floor).toBe(0);
    expect(company.perch).toBeNull();
  });

  test("nobody without wings rides, and nobody rides on a shell or on somebody much smaller", () => {
    for (const [one, other] of [["black", "strider"], ["thala-glider", "tortoise"], ["thala-glider", "rat"]] as const) {
      const company = newCompany([petAt(one, 500), petAt(other, 640)]);
      Object.assign(company, { surpriseAt: Infinity, rideAt: 0.5 });
      go(company, 25, () => expect(company.perch).toBeNull());
    }
  });
});

describe("tendrils", () => {
  /** Brings the two together for this scene alone, and says how near their faces were while `one` had its mouth open, and how still they stood. */
  function facesOf(one: PetKind, other: PetKind): { nearest: number; fastest: number } {
    const [first, second] = [petAt(one, 500), petAt(other, 640)];
    const company = newCompany([first, second]);
    Object.assign(company, { surpriseAt: Infinity, rideAt: Infinity });
    for (const pet of company.pets) Object.assign(pet, { storyAt: Infinity, plan: [] });
    const scene = SCENES.find(({ name }) => name === "tendrils")!;
    company.aloneUntil.set(first, Infinity).set(second, Infinity);
    company.meetings.push({ cast: [first, second], scene, part: -1, t: 0 });
    let [nearest, fastest] = [Infinity, 0];
    for (let i = 0; i < 16 / STEP; i++) {
      const was = [first.x, second.x];
      stepCompany(company, ROOM);
      if (first.plan[0]?.do !== "feelFriend" || first.mouth.at < 0.9) continue;
      nearest = Math.min(nearest, size(minus(first.joints[HEAD]!, second.joints[HEAD]!)));
      fastest = Math.max(fastest, ...[first, second].map(({ x }, j) => Math.abs(x - was[j]!) / STEP));
    }
    return { nearest, fastest };
  }

  test.each(["oren-elder", "corgi", "horse"] as const)("an elder reaches the face of a %s with them, and both stand quite still", (kind) => {
    const { nearest, fastest } = facesOf("oren-elder", kind);
    const elder = petAt("oren-elder", 0);
    const { tendrils, skull, snout } = bodyOf(elder);
    // From the middle of its own head to the tips, and then half a face.
    expect(nearest).toBeLessThan((skull + snout.narrow + tendrils) * elder.size + 11);
    expect(fastest).toBeLessThan(2);
  });
});

describe("a mind in a box", () => {
  const run = (pet: Pet, seconds: number, each: () => void = () => {}): void => {
    for (let i = 0; i < seconds / STEP; i++) {
      stepPet(pet, ROOM);
      each();
    }
  };

  test("frightened, the box comes down with it inside, and what carried it is folded up under it", () => {
    const pet = petAt("quiet", 500);
    plan(pet);
    run(pet, 1);
    const [stands, over] = [pet.joints[HEAD]![1], pet.joints[HEAD]![1] - pet.hip.y];
    plan(pet, { do: "startle" });
    run(pet, 1.4);
    expect(pet.joints[HEAD]![1]).toBeLessThan(stands - 3);
    expect(pet.eyes.at).toBeLessThan(0.1);
    expect(Math.abs(pet.joints[HEAD]![1] - pet.hip.y - over)).toBeLessThan(1);
    run(pet, 6);
    expect(Math.abs(pet.joints[HEAD]![1] - stands)).toBeLessThan(1);
  });

  test.each([-1, 1])("it turns to whoever is near, and bobs (%i)", (way) => {
    const pet = petAt("quiet", 500);
    pet.others = [{ x: 500 + way * 90, floor: 0 }, { x: 500 - way * 300, floor: 0 }];
    plan(pet, { do: "float" });
    const heights: number[] = [];
    run(pet, 4, () => heights.push(pet.joints[HEAD]![1]));
    // Its head turns to the side of the near one, from where it stands.
    expect(Math.sign(Math.cos(pet.yaw + pet.head.yaw.at))).toBe(way);
    expect(Math.max(...heights.slice(480)) - Math.min(...heights.slice(480))).toBeGreaterThan(0.5);
  });
});
