/** Things as they are seen: each on a sheet of its own, and what shows that one is picked. */
import { type Box, paintBoxes, paintPole } from "./looks";
import { type Thing, cornerAt, cornersOf, levelsOf } from "./things";

type Ink = CanvasRenderingContext2D;

/** Something on a sheet as large as this, in points of the page. It is painted from the sheet's own top left. */
export interface Painted {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly high: number;
  /** While this, the size and the place are the same, so is the picture. */
  readonly look: string;
  readonly draw: (ink: Ink) => void;
}

const THICK = 13;
const POLE = 16;
/** Grass and puffs go over the edge. */
const AROUND = 12;

/** Counted from the thing's own corner. */
function boxesOf(thing: Thing): Box[] {
  const levels = levelsOf(thing).map(({ from, to, top }): Box => ({ x: from - thing.x, y: top - thing.y, wide: to - from, high: THICK }));
  if (thing.kind !== "box") return levels;
  const walls = [0, thing.wide - THICK].map((x): Box => ({ x, y: 0, wide: THICK, high: thing.high + THICK }));
  return [...walls, ...levels];
}

/** What holds it up: a tower its one pole, and stairs one from each step to the next. Clouds need none between steps. */
function polesOf(thing: Thing): Box[] {
  // It ends a little under the top, where whatever lies on it covers it.
  const pole = (middle: number, from: number, to: number): Box => ({ x: middle - POLE / 2, y: from + 4, wide: POLE, high: to - from - 4 });
  if (thing.kind === "tower") return [pole(thing.wide / 2, 0, thing.high)];
  if (thing.kind !== "stairs" || thing.look === "cloud") return [];
  const steps = boxesOf(thing).toSorted((a, b) => a.x - b.x);
  return steps.slice(1).map((step, i) => pole(step.x + (thing.isTurned ? -1 : 1) * (POLE / 2), Math.min(steps[i]!.y, step.y), Math.max(steps[i]!.y, step.y) + THICK));
}

export function paintThing(ink: Ink, thing: Thing): void {
  for (const pole of polesOf(thing)) paintPole(ink, pole);
  paintBoxes(ink, thing.look, boxesOf(thing));
}

export const pictureOf = (thing: Thing): Painted => ({
  x: thing.x - AROUND, y: thing.y - AROUND, wide: thing.wide + AROUND * 2, high: thing.high + THICK + AROUND * 2,
  look: `${thing.kind} ${thing.look} ${thing.isTurned ?? false}`,
  draw: (ink) => {
    ink.translate(AROUND, AROUND);
    paintThing(ink, thing);
  },
});

const BLUE = "#4f8ff7";
const GRIP = 5;
/** Round button that takes it away, over its right end. */
const BIN = { round: 11, over: 26 } as const;
const MARGIN = { side: 16, over: BIN.over + BIN.round + 3 } as const;

export const isOnBin = (thing: Thing, [x, y]: readonly [number, number]): boolean => Math.hypot(x - thing.x - thing.wide, y - thing.y + BIN.over) < BIN.round + 3;

function disc(ink: Ink, color: string, x: number, y: number, round: number): void {
  ink.fillStyle = color;
  ink.beginPath();
  ink.arc(x, y, round, 0, Math.PI * 2);
  ink.fill();
}

function paintBin(ink: Ink, x: number, y: number): void {
  disc(ink, "#ffffff", x, y, BIN.round + 1.5);
  disc(ink, "#e5484d", x, y, BIN.round);
  ink.strokeStyle = "#ffffff";
  ink.lineWidth = 2;
  ink.lineCap = "round";
  ink.beginPath();
  for (const way of [1, -1]) {
    ink.moveTo(x - 3.5, y - 3.5 * way);
    ink.lineTo(x + 3.5, y + 3.5 * way);
  }
  ink.stroke();
}

/** Its corners to pull at, and the button. */
export const gripsOf = (thing: Thing): Painted => ({
  x: thing.x - MARGIN.side, y: thing.y - MARGIN.over, wide: thing.wide + MARGIN.side * 2, high: thing.high + THICK + MARGIN.over + MARGIN.side, look: "grips",
  draw: (ink) => {
    ink.translate(MARGIN.side - thing.x, MARGIN.over - thing.y);
    if (thing.high) {
      ink.strokeStyle = "rgb(79 143 247 / 0.6)";
      ink.lineWidth = 1;
      ink.beginPath();
      ink.rect(thing.x, thing.y, thing.wide, thing.high);
      ink.stroke();
    }
    for (const corner of cornersOf(thing)) {
      const [x, y] = cornerAt(thing, corner);
      disc(ink, BLUE, x, y, GRIP + 2);
      disc(ink, "#ffffff", x, y, GRIP);
    }
    paintBin(ink, thing.x + thing.wide, thing.y - BIN.over);
  },
});
