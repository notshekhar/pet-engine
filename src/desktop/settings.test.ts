import { describe, expect, test } from "bun:test";

import { type Keep, PetSettingsStore } from "./settings";

const inMemory = (): Keep => {
  const kept = new Map<string, unknown>();
  return { get: (key) => kept.get(key), set: (key, value) => void kept.set(key, value) };
};
const RELEASED = { isDevBuild: false };

describe("the pet's settings", () => {
  test("nobody has said anything yet: it lives by itself, if its app has it on", () => {
    expect(new PetSettingsStore(inMemory(), RELEASED).current).toEqual({ on: false, kind: "black", friends: [], size: "medium", followsCursor: false, inCage: false, hears: false, speaks: false, showsSurfaces: false, showsSkeleton: false });
    expect(new PetSettingsStore(inMemory(), { ...RELEASED, atFirst: { on: true, hears: true } }).current).toMatchObject({ on: true, hears: true, inCage: false });
  });

  test("a pet that is on at first can be switched off for good", () => {
    const keep = inMemory();
    new PetSettingsStore(keep, { ...RELEASED, atFirst: { on: true } }).save({ on: false });
    expect(new PetSettingsStore(keep, { ...RELEASED, atFirst: { on: true } }).current.on).toBe(false);
  });

  test("a change is kept and told, and nonsense is left out", () => {
    const keep = inMemory();
    const pet = new PetSettingsStore(keep, RELEASED);
    const told: unknown[] = [];
    pet.onChange((settings) => told.push(settings));
    pet.save({ kind: "fox", size: "huge", followsCursor: "yes" });
    expect(new PetSettingsStore(keep, RELEASED).current).toMatchObject({ kind: "fox", size: "medium", followsCursor: false });
    expect(told).toEqual([pet.current]);
  });

  test("friends are kept, but no animals that do not exist", () => {
    const pet = new PetSettingsStore(inMemory(), RELEASED);
    expect(pet.save({ friends: ["corgi", "fox"] }).friends).toEqual(["corgi", "fox"]);
    expect(pet.save({ friends: ["dragon"] }).friends).toEqual(["corgi", "fox"]);
    expect(pet.save({ friends: "corgi" }).friends).toEqual(["corgi", "fox"]);
  });

  test("only an app that runs from source shows bones", () => {
    const keep = inMemory();
    new PetSettingsStore(keep, { ...RELEASED, isDevBuild: true }).save({ showsSkeleton: true });
    expect(new PetSettingsStore(keep, { ...RELEASED, isDevBuild: true }).current.showsSkeleton).toBe(true);
    expect(new PetSettingsStore(keep, RELEASED).current.showsSkeleton).toBe(false);
  });

  test("whoever is locked in follows nobody, and whoever follows you is let out", () => {
    const store = new PetSettingsStore(inMemory(), RELEASED);
    store.save({ followsCursor: true });
    expect(store.save({ inCage: true })).toMatchObject({ inCage: true, followsCursor: false });
    expect(store.save({ followsCursor: true })).toMatchObject({ inCage: false, followsCursor: true });
  });
});
