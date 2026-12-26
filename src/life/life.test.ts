import { describe, expect, test } from "bun:test";

import { MOST_PETS } from "../desktop/choosing";
import { ANIMALS } from "../engine/animals";
import { lockOf } from "../engine/cage";
import { HEAD, STEP } from "../engine/skeleton";
import { type LifeOptions, PetLife } from "./life";
import { type PetRoom, placeOf, spotAt } from "./room";
import { marksIn } from "../page/surfaceMarks";

const OPTIONS: LifeOptions = { kinds: ["ginger"], size: "medium", follows: false, inCage: false };
const LOCKED: LifeOptions = { ...OPTIONS, inCage: true };
const DOCK = { id: "dock", from: 450, to: 1060, top: 894, isHome: true };
const SCREEN = { id: "screen", from: 0, to: 1512, top: 949 };
const room = (...surfaces: PetRoom["surfaces"]): PetRoom => ({ width: 1512, height: 949, surfaces: [SCREEN, ...surfaces] });

/** Where on the page the line is that it stands on. */
const standsAt = (life: PetLife): number => life.onPage([life.pet.x, life.pet.floor, 0])[1];
const live = (life: PetLife, seconds: number): void => { for (let t = 0; t < seconds; t += 1 / 60) life.advance(1 / 60); };

describe("the pet's room", () => {
  test("a point of the page is the same point again when it comes back from the room", () => {
    for (const follows of [false, true]) {
      const { view, world } = placeOf(room(DOCK), { size: "large", follows });
      const spot = spotAt(view, 700, 400);
      const life = new PetLife(room(DOCK), { ...OPTIONS, size: "large", follows }, 1);
      const [x, y] = life.onPage(follows ? [spot.x, 0, spot.z] : [spot.x, spot.y, 0]);
      expect([x, y].map(Math.round)).toEqual([700, 400]);
      expect(spot.x).toBeLessThan(world.right);
    }
  });
});

describe("the pet's life", () => {
  test("starts at home: on the Dock, or at the bottom of the screen when there is none", () => {
    expect(standsAt(new PetLife(room(DOCK), OPTIONS, 1))).toBeCloseTo(DOCK.top - 3);
    expect(standsAt(new PetLife(room(), OPTIONS, 1))).toBeCloseTo(SCREEN.top - 3);
  });

  test("as many as there may be begin side by side on the Dock, not in a heap", () => {
    const kinds = ANIMALS.slice(0, MOST_PETS).map(({ id }) => id);
    const places = new PetLife(room(DOCK), { ...OPTIONS, kinds }, 1).pets.map(({ x }) => x).sort((one, other) => one - other);
    for (const [i, x] of places.slice(1).entries()) expect(x - places[i]!).toBeGreaterThan(20);
  });

  test("goes home when the Dock comes into view, and is there most of the time", () => {
    const life = new PetLife(room(), OPTIONS, 1);
    live(life, 2);
    life.enter(room(DOCK));
    const isHome = (): boolean => !life.pet.inAir && Math.abs(standsAt(life) - (DOCK.top - 3)) < 1;
    for (let tenth = 0; tenth < 100 && !isHome(); tenth++) live(life, 0.1);
    expect(isHome()).toBe(true);
    let atHome = 0;
    for (let second = 0; second < 240; second++) {
      live(life, 1);
      if (isHome()) atHome++;
    }
    expect(atHome).toBeGreaterThan(150);
  });

  test("falls onto what is below when the Dock goes away", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    live(life, 0.5);
    expect(life.enter(room())).toBe(life);
    life.pet.plan = [{ do: "rest", for: 9, t: 0 }];
    live(life, 2);
    expect(standsAt(life)).toBeCloseTo(SCREEN.top - 3);
  });

  test("another animal takes over where the last one was, and knows what the app does", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    life.tell({ kind: "mood", mood: "busy" });
    live(life, 3);
    const next = life.become({ ...OPTIONS, kinds: ["shiba"] });
    expect(next.pet).toMatchObject({ kind: "shiba", mood: "busy" });
    expect(next.pet.x).toBeCloseTo(life.pet.x, 0);
  });

  test("one that follows the pointer runs to it", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1).become({ ...OPTIONS, follows: true });
    const { x, z } = spotAt(life.view, 300, 250);
    life.tell({ kind: "point", x, z });
    live(life, 4);
    const [px, py] = life.onPage([life.pet.x, 0, life.pet.z]);
    expect(Math.hypot(px - 300, py - 250)).toBeLessThan(60);
  });

  test("begins to follow the pointer from where it is, and is no other pet", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    live(life, 2);
    const { pet } = life;
    const before = life.onPage(pet.joints[HEAD]!);
    expect(life.become({ ...OPTIONS, follows: true }).pet).toBe(pet);
    const after = life.onPage(pet.joints[HEAD]!);
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(6);
  });

  test("falls when it no longer follows the pointer, and lands on what is below", () => {
    const life = new PetLife(room(DOCK), { ...OPTIONS, follows: true }, 1);
    const { x, z } = spotAt(life.view, 760, 300);
    life.tell({ kind: "point", x, z });
    live(life, 5);
    const heights = (): number => life.onPage(life.pet.joints[HEAD]!)[1];
    const before = heights();
    life.become(OPTIONS);
    expect(Math.abs(heights() - before)).toBeLessThan(6);
    live(life, 0.3);
    expect(life.pet.loose).not.toBeNull();
    expect(heights()).toBeGreaterThan(before + 20);
    expect(heights()).toBeLessThan(DOCK.top - 100);
    live(life, 2);
    expect(life.pet.loose).toBeNull();
    expect(standsAt(life)).toBeCloseTo(DOCK.top - 3);
  });

  test("falls onto the Dock that came while it followed the pointer", () => {
    const life = new PetLife(room(), { ...OPTIONS, follows: true }, 1).enter(room(DOCK));
    const { x, z } = spotAt(life.view, 760, 300);
    life.tell({ kind: "point", x, z });
    live(life, 5);
    life.become(OPTIONS);
    live(life, 2.4);
    expect(standsAt(life)).toBeCloseTo(DOCK.top - 3);
  });

  test("is touched where it is seen, and nowhere else", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    const [x, y] = life.onPage(life.pet.joints[HEAD]!);
    expect(life.touchedAt(x, y)).toEqual({ what: "pet", pet: life.pet });
    expect(life.touchedAt(...life.onPage([life.pet.wool.x, life.pet.wool.y, life.pet.wool.z]))).toEqual({ what: "wool", pet: life.pet });
    expect(life.touchedAt(x, y - 80)).toBeNull();
  });

  test("a window that opens is looked at, and the Dock is not: that is home", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    live(life, 1);
    const isStaring = (): boolean => life.pet.plan[0]?.do === "stare";
    life.enter(room());
    life.enter(room(DOCK));
    live(life, 0.3);
    expect(isStaring()).toBe(false);
    const window = { id: "window:7", from: 100, to: 400, top: 500 };
    let hasLooked = false;
    live(life, 4);
    life.enter(room(DOCK, window));
    for (let tenth = 0; tenth < 10; tenth++) {
      live(life, 0.1);
      hasLooked ||= isStaring();
    }
    expect(hasLooked).toBe(true);
  });

  test("a friend drops in from above and lands, and who was there stays who it was", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    live(life, 1);
    const { pet } = life;
    life.become({ ...OPTIONS, kinds: ["ginger", "corgi", "fox"] });
    expect(life.pets.map(({ kind }) => kind)).toEqual(["ginger", "corgi", "fox"]);
    expect(life.pet).toBe(pet);
    const [, corgi, fox] = life.pets;
    expect(life.onPage(corgi!.joints[HEAD]!)[1]).toBeLessThan(200);
    live(life, 4);
    for (const friend of [corgi!, fox!]) expect(friend.loose).toBeNull();
    life.become({ ...OPTIONS, kinds: ["fox"] });
    expect(life.pets).toEqual([fox!]);
  });

  test("you take the one you point at", () => {
    const life = new PetLife(room(DOCK), { ...OPTIONS, kinds: ["ginger", "corgi"] }, 1);
    const corgi = life.pets[1]!;
    expect(life.touchedAt(...life.onPage(corgi.joints[HEAD]!))?.pet).toBe(corgi);
  });

  test("starts locked in when it was locked in, and a click on the lock is a click on nothing else", () => {
    const life = new PetLife(room(DOCK), LOCKED, 1);
    expect(life.cage?.part).toBe("shut");
    expect(life.touchedAt(...life.onPage(lockOf(life.cage!)))).toEqual({ what: "lock", pet: null });
    expect(life.become({ ...LOCKED, inCage: false }).cage?.part).toBe("goes");
    expect(life.touchedAt(...life.onPage(lockOf(life.cage!)))?.what).not.toBe("lock");
    live(life, 6);
    expect(life.cage).toBeNull();
  });

  test("stays locked in when it gets another size, and when a friend moves in", () => {
    const life = new PetLife(room(DOCK), LOCKED, 1).become({ ...LOCKED, size: "large" });
    expect(life.cage?.part).toBe("shut");
    life.become({ ...LOCKED, size: "large", kinds: ["ginger", "corgi", "fox"] });
    live(life, 5);
    expect(life.pets).toHaveLength(3);
    expect(life.cage?.part).toBe("shut");
    for (const { x } of life.pets) expect(Math.abs(x - life.cage!.x)).toBeLessThan(life.cage!.wide / 2);
  });

  test("leaves the cage behind when it begins to follow the pointer", () => {
    const life = new PetLife(room(DOCK), LOCKED, 1);
    life.become({ ...LOCKED, inCage: false, follows: true });
    expect(life.cage).toBeNull();
    const { x, z } = spotAt(life.view, 300, 250);
    life.tell({ kind: "point", x, z });
    live(life, 4);
    const [px, py] = life.onPage([life.pet.x, 0, life.pet.z]);
    expect(Math.hypot(px - 300, py - 250)).toBeLessThan(60);
  });

  test("the marks lie on the very edges, whatever its size, and in the cage only on its floor", () => {
    const window = { id: "window:7", from: 100, to: 400, top: 500 };
    for (const size of ["small", "large"] as const) {
      const marks = marksIn(new PetLife(room(DOCK, window), { ...OPTIONS, size }, 1));
      expect(marks.map(({ id, kind, left, top, width }) => [id, kind, left, top, width])).toEqual([["screen", "ground", 0, 949, 1512], ["dock", "home", 450, 894, 610], ["window:7", "other", 100, 500, 300]]);
    }
    expect(marksIn(new PetLife(room(DOCK, window), LOCKED, 1)).map(({ id }) => id)).toEqual(["dock"]);
    expect(marksIn(new PetLife(room(DOCK), { ...OPTIONS, follows: true }, 1))).toEqual([]);
  });

  test("goes on from where it was after a long sleep of the computer", () => {
    const life = new PetLife(room(DOCK), OPTIONS, 1);
    life.advance(3600);
    expect(life.pet.step * STEP).toBeLessThan(0.25);
  });
});
