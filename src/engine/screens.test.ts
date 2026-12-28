import { describe, expect, test } from "bun:test";

import { type Screen, bottomAt, homeOf, rowAt, sceneAt, withinScreens } from "./screens";
import type { World } from "./surfaces";

/** Beside each other: the second one's bottom is higher. The third stands over the first. */
const LOW: Screen = { left: 0, right: 900, bottom: 0, top: 560 };
const HIGH: Screen = { left: 900, right: 1700, bottom: 100, top: 700 };
const OVER: Screen = { left: 0, right: 900, bottom: 560, top: 1100 };
const DOCK = { id: "dock", from: 200, to: 700, y: 32, isHome: true };
const world: World = {
  left: 0, right: 1700, top: 1100, depth: 0, screens: [LOW, HIGH, OVER],
  surfaces: [{ id: "screen", from: 0, to: 900, y: 0 }, { id: "high", from: 900, to: 1700, y: 100 }, { id: "over", from: 0, to: 900, y: 560 }, DOCK],
};
const sidesAt = (x: number, y: number): readonly number[] => [withinScreens(world, x, y).left, withinScreens(world, x, y).right];

describe("where one screen ends and another begins", () => {
  test("there is a wall where nothing goes on, and none where something does", () => {
    expect(sidesAt(850, 20)).toEqual([0, 900]);
    expect(sidesAt(850, 300)).toEqual([0, 1700]);
    expect(sidesAt(950, 300)).toEqual([0, 1700]);
  });

  test("there is no ceiling under another screen", () => {
    expect(withinScreens(world, 300, 300).top).toBe(1100);
    expect(withinScreens(world, 1200, 300).top).toBe(700);
  });

  test("whatever got to where no screen is goes to the nearest", () => {
    expect(sidesAt(1200, 80)).toEqual([0, 1700]);
    expect(bottomAt(world, 1200, 80)).toBe(100);
    expect(bottomAt(world, 300, -20)).toBe(0);
  });

  test("one screen is all there is, as it always was", () => {
    const { screens: _, ...one } = world;
    expect(withinScreens(one, 300, 300)).toBe(one);
    expect(sceneAt(one, 300, 300)).toBe(one);
  });

  test("a scene has the screens with one floor, and nothing of the others", () => {
    const beside = { ...HIGH, bottom: 0 };
    expect(rowAt([LOW, beside, OVER], 300, 20)).toEqual([LOW, beside]);
    const scene = sceneAt(world, 1200, 100);
    expect([scene.left, scene.right, scene.top]).toEqual([900, 1700, 700]);
    expect(scene.surfaces.map(({ id }) => id)).toEqual(["high"]);
  });

  test("home is only home to whoever is on its screen", () => {
    expect(homeOf({ x: 100, floor: 0 }, world)).toBe(DOCK);
    expect(homeOf({ x: 1200, floor: 100 }, world)).toBeUndefined();
  });
});
