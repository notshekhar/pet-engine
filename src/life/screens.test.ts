import { describe, expect, test } from "bun:test";

import type { Pet } from "../engine/pet";
import { HEAD } from "../engine/skeleton";
import { type LifeOptions, PetLife } from "./life";
import { type PetRoom, type PetScreen, type PetSurface, spotAt } from "./room";

const OPTIONS: LifeOptions = { kinds: ["ginger"], size: "medium", follows: false, inCage: false };
const LAPTOP: PetScreen = { id: 1, x: 0, y: 0, width: 1512, height: 949 };
const DOCK: PetSurface = { id: "dock", from: 430, to: 1082, top: 894, isHome: true };

function roomOf(...others: PetScreen[]): PetRoom {
  const screens = [LAPTOP, ...others];
  const [left, top] = [Math.min(...screens.map(({ x }) => x)), Math.min(...screens.map(({ y }) => y))];
  const [right, bottom] = [Math.max(...screens.map(({ x, width }) => x + width)), Math.max(...screens.map(({ y, height }) => y + height))];
  return { left, top, width: right - left, height: bottom - top, screens, surfaces: [...screens.map(({ id, x, y, width, height }) => ({ id: `screen:${id}`, from: x, to: x + width, top: y + height })), DOCK] };
}

/** Where another one can be put. */
const PLACES: Record<string, PetScreen> = {
  "to the right, its bottom higher": { id: 2, x: 1512, y: -300, width: 1920, height: 1000 },
  "to the right, its bottom lower": { id: 2, x: 1512, y: 0, width: 1920, height: 1080 },
  "to the left": { id: 2, x: -1920, y: 0, width: 1920, height: 949 },
  "over it": { id: 2, x: -200, y: -1088, width: 1920, height: 1055 },
  "under it": { id: 2, x: 0, y: 982, width: 1512, height: 900 },
};

const live = (life: PetLife, seconds: number, each = () => {}): void => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    life.advance(1 / 60);
    each();
  }
};
const whereIs = (life: PetLife, pet = life.pet): readonly [x: number, y: number] => life.onPage([pet.x, pet.floor, 0]);
const isOn = ({ x, y, width, height }: PetScreen, [px, py]: readonly [number, number], margin = 0): boolean => px >= x - margin && px <= x + width + margin && py >= y - margin && py <= y + height + margin;

/** Takes it by the neck and brings it there. `speed`: how fast the hand still goes when it lets go, in points a second. */
function carry(life: PetLife, x: number, y: number, speed = 0): void {
  const at = (px: number, py: number) => spotAt(life.view, px, py);
  life.tell({ kind: "grab", what: "pet", ...at(...life.onPage(life.pet.joints[HEAD]!)) });
  live(life, 0.3);
  life.tell({ kind: "move", ...at(x, y) });
  live(life, 1);
  if (speed) for (let t = 0; t < 0.12; t += 1 / 60) {
    life.tell({ kind: "move", ...at(x + speed * t, y) });
    life.advance(1 / 60);
  }
  life.tell({ kind: "drop" });
}

const bodyOnPage = (life: PetLife, pet: Pet): readonly [number, number] => life.onPage(pet.joints[HEAD]!);

describe("a pet with several screens", () => {
  for (const [place, other] of Object.entries(PLACES)) {
    test(`you can carry it to one ${place}, and it stands on the bottom of that`, () => {
      const life = new PetLife(roomOf(other), OPTIONS, 1);
      live(life, 1);
      carry(life, other.x + 900, other.y + other.height - 250);
      expect(isOn(other, bodyOnPage(life, life.pet))).toBe(true);
      live(life, 2.5);
      expect(life.pet.loose).toBeNull();
      const [x, y] = whereIs(life);
      expect(isOn(other, [x, y])).toBe(true);
      expect(y).toBeCloseTo(other.y + other.height - 3);
    });

    test(`it never gets to where no screen is, with one ${place}`, () => {
      const life = new PetLife(roomOf(other), OPTIONS, 3);
      let lost = 0;
      const look = (): void => {
        const middle = life.onPage([life.pet.x, (life.pet.hip.y + life.pet.chest.y) / 2, 0]);
        if (![LAPTOP, other].some((screen) => isOn(screen, middle, 40))) lost++;
      };
      for (const [x, speed] of [[1200, 4000], [300, -4000], [900, 2500]] as const) {
        carry(life, x, 500, speed);
        live(life, 25, look);
      }
      expect(lost).toBe(0);
    });
  }

  test("dropped right at the edge of a screen it lands on that one's bottom, not on a lower one's", () => {
    const other = PLACES["to the right, its bottom higher"]!;
    const life = new PetLife(roomOf(other), OPTIONS, 1);
    carry(life, other.x + 600, other.y + other.height - 6);
    live(life, 2);
    expect(whereIs(life)[1]).toBeCloseTo(other.y + other.height - 3);
  });

  test("thrown hard it flies over to the next screen, and against the wall where there is none", () => {
    const other = PLACES["to the right, its bottom lower"]!;
    for (const [room, crosses] of [[roomOf(other), true], [roomOf(), false]] as const) {
      const life = new PetLife(room, OPTIONS, 1);
      carry(life, 1300, 300, 4000);
      let farthest = 0;
      live(life, 1.5, () => { farthest = Math.max(farthest, whereIs(life)[0]); });
      expect(farthest > 1512).toBe(crosses);
    }
  });

  test("it stays on the screen you have put it on, though the Dock is on another", () => {
    const other = PLACES["over it"]!;
    const life = new PetLife(roomOf(other), OPTIONS, 1);
    carry(life, 700, other.y + 700);
    live(life, 60);
    expect(isOn(other, whereIs(life))).toBe(true);
  });

  test("by itself it gets up to a screen whose bottom is much higher", () => {
    const other: PetScreen = { id: 2, x: 1512, y: -400, width: 1920, height: 1000 };
    const life = new PetLife(roomOf(other), OPTIONS, 1);
    carry(life, 1300, 800);
    live(life, 2);
    life.pet.plan = [{ do: "travel", to: "screen:2", pace: "run", t: 0 }];
    let isThere = false;
    live(life, 6, () => { isThere ||= !life.pet.inAir && isOn(other, whereIs(life)); });
    expect(isThere).toBe(true);
  });

  test("they begin in the middle of the first screen, not where two of them meet", () => {
    const life = new PetLife({ ...roomOf({ id: 2, x: 1512, y: -131, width: 1920, height: 1080 }), surfaces: [{ id: "screen", from: 0, to: 3432, top: 949 }] }, OPTIONS, 1);
    expect(whereIs(life)[0]).toBeCloseTo(756);
  });

  test("when its screen is taken away it is on the one that is left", () => {
    const other = PLACES["to the left"]!;
    const life = new PetLife(roomOf(other), OPTIONS, 1);
    carry(life, -900, 700);
    live(life, 2);
    const next = life.enter(roomOf());
    live(next, 2);
    expect(isOn(LAPTOP, whereIs(next))).toBe(true);
  });

  test("another screen that is put beside it does not move it", () => {
    const life = new PetLife(roomOf(), OPTIONS, 1);
    live(life, 1);
    const [x, y] = whereIs(life);
    const next = life.enter(roomOf(PLACES["to the left"]!));
    expect(whereIs(next)[0]).toBeCloseTo(x);
    expect(whereIs(next)[1]).toBeCloseTo(y);
  });

  test("a tornado is only on the screen they are on, and the cage only where it stands", () => {
    const other = PLACES["over it"]!;
    const life = new PetLife(roomOf(other), OPTIONS, 1);
    live(life, 1);
    life.surpriseThem("tornado");
    expect(life.surprise).not.toBeNull();
    expect([life.surpriseOn(0), life.surpriseOn(1)].map(Boolean)).toEqual([true, false]);
    const locked = new PetLife(roomOf(other), { ...OPTIONS, inCage: true }, 1);
    expect([locked.cageOn(0), locked.cageOn(1)].map(Boolean)).toEqual([true, false]);
  });
});
