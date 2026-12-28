import { describe, expect, test } from "bun:test";

import { type Display, areaOf, roomOn } from "./screens";
import { surfacesOf } from "./surfaces";

const LAPTOP: Display = { id: 1, bounds: { x: 0, y: 0, width: 1512, height: 982 }, workArea: { x: 0, y: 33, width: 1512, height: 894 } };
/** To the left, larger, and with its bottom further down. */
const DESK: Display = { id: 2, bounds: { x: -1920, y: 0, width: 1920, height: 1080 }, workArea: { x: -1920, y: 25, width: 1920, height: 1055 } };
const DOCK = { x: 430, y: 927, width: 652, height: 55 };

const areas = [LAPTOP, DESK].map((display) => areaOf(display, true));
const seen = (more: Partial<Parameters<typeof surfacesOf>[0]> = {}) => surfacesOf({ screens: areas, dock: DOCK, windows: [], size: "medium", ...more }).map(({ id, from, to, top }) => [id, from, to, top]);

describe("several screens", () => {
  test("are one room, counted from the corner of the one the page is on", () => {
    expect(roomOn(areas)).toEqual({
      left: -1920, top: -8, width: 3432, height: 1055,
      screens: [{ id: 1, x: 0, y: 0, width: 1512, height: 949 }, { id: 2, x: -1920, y: -8, width: 1920, height: 1055 }],
    });
  });

  test("a taskbar is not part of a screen, and what is under a Dock is", () => {
    expect(areaOf(LAPTOP, false).height).toBe(894);
    expect(areaOf(LAPTOP, true).height).toBe(949);
  });

  test("each has a bottom to stand on, and the Dock is where it is", () => {
    expect(seen()).toEqual([["screen", 0, 1512, 949], ["screen:-1920:1080", -1920, 0, 1047], ["dock", 430, 1082, 894]]);
  });

  test("they stay on the screen their app is on", () => {
    expect(seen({ stay: areas[1]!, dock: null }).map(([id]) => id)).toEqual(["screen:-1920:1080", "screen"]);
  });

  test("windows are there on all of them", () => {
    expect(seen({ dock: null, windows: [{ id: 5, x: -1500, y: 400, width: 800, height: 500 }] })).toContainEqual(["window:5", -1500, -700, 367]);
  });

  test("two bottoms at one height are one floor, and so is a window over both", () => {
    const level = [areas[0]!, { id: 3, x: 1512, y: 182, width: 1280, height: 800 }];
    expect(seen({ screens: level, dock: null, windows: [{ id: 5, x: 1400, y: 500, width: 400, height: 300 }] })).toEqual([["screen", 0, 2792, 949], ["window:5", 1400, 1800, 467]]);
  });

  test("one over the other are two floors", () => {
    const over = { id: 4, x: -200, y: -1055, width: 1920, height: 1055 };
    expect(seen({ screens: [areas[0]!, over], dock: null })).toEqual([["screen", 0, 1512, 949], ["screen:-200:0", -200, 1720, -33]]);
  });
});
