import { describe, expect, test } from "bun:test";

import { OwnSurfaces, type Shelf } from "./ownSurfaces";
import type { At } from "./touch";

const DOCK = { id: "dock", from: 450, to: 1060, top: 894, isHome: true };
const ROOM = { width: 1512, height: 949, surfaces: [{ id: "screen", from: 0, to: 1512, top: 949 }, DOCK] };

function board(kept?: string) {
  const kept_ = new Map(kept ? [["pet-engine.surfaces", kept]] : []);
  const shelf: Shelf = { getItem: (key) => kept_.get(key) ?? null, setItem: (key, value) => void kept_.set(key, value) };
  let changes = 0;
  const own = new OwnSurfaces(shelf, () => { changes++; });
  const stroke = (...points: At[]): void => {
    own.down(points[0]!);
    for (const at of points.slice(1)) own.move(at, ROOM);
    own.up(ROOM);
  };
  return { own, shelf, stroke, changes: () => changes, again: () => new OwnSurfaces(shelf, () => {}) };
}

describe("floors and boxes of your own", () => {
  test("a line is a floor, drawn from either end, and is there the next time too", () => {
    const { own, stroke, changes, again } = board();
    stroke([600, 300], [500, 310], [200, 320]);
    expect(own.all).toEqual([{ id: "own:1", from: 200, to: 600, top: 300 }]);
    expect(changes()).toBe(1);
    expect(again().all).toEqual(own.all);
  });

  test("a box has walls as high as you have drawn it, and lies on the Dock when it is drawn round something there", () => {
    const { own, stroke } = board();
    stroke([600, 700], [900, 903]);
    expect(own.all).toEqual([{ id: "own:1", from: 600, to: 900, top: DOCK.top, walls: DOCK.top - 700 }]);
  });

  test("what is too short to turn round on is nothing", () => {
    const { own, stroke } = board();
    stroke([600, 300], [680, 300]);
    expect(own.all).toEqual([]);
  });

  test("you drag one to another place, and a click takes it away", () => {
    const { own, stroke, again } = board();
    stroke([200, 300], [600, 300]);
    stroke([300, 302], [350, 380], [320, 402]);
    expect(own.all).toEqual([{ id: "own:1", from: 220, to: 620, top: 400 }]);
    stroke([100, 600], [400, 600]);
    stroke([400, 401]);
    expect(own.all.map(({ id }) => id)).toEqual(["own:2"]);
    expect(again().all).toEqual(own.all);
  });

  test("what cannot be read is left out", () => {
    expect(board("nonsense").own.all).toEqual([]);
    expect(board('[{"id":"own:3","from":1,"to":200,"top":50},{"id":"dock","from":1,"to":2,"top":3},null]').own.all.map(({ id }) => id)).toEqual(["own:3"]);
  });
});
