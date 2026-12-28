/** What things are made of, painted into any upright box. */
import type { Look } from "./things";

type Ink = CanvasRenderingContext2D;
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly high: number;
}

const TURN = Math.PI * 2;
/** Always the same number for the same place, from 0 to 1: nothing flickers while it is moved. */
const chance = (i: number): number => { const at = Math.sin(i * 127.1 + 3.7) * 43758.5; return at - Math.floor(at); };
/** So many of something that is about `long`, along the box. */
const along = (length: number, long: number): readonly number[] => Array.from({ length: Math.max(1, Math.round(length / long)) }, (_, i) => i);

function block(ink: Ink, { x, y, wide, high }: Box, round: number, by = 0): void {
  ink.beginPath();
  ink.roundRect(x - by, y - by, wide + by * 2, high + by * 2, round + by);
}

function filled(ink: Ink, box: Box, color: string, round = 0): void {
  ink.fillStyle = color;
  block(ink, box, round);
  ink.fill();
}

/** What is painted in here stays in the box. */
function inside(ink: Ink, box: Box, round: number, paint: () => void): void {
  ink.save();
  block(ink, box, round);
  ink.clip();
  paint();
  ink.restore();
}

function line(ink: Ink, color: string, thick: number, points: readonly (readonly [number, number])[]): void {
  ink.strokeStyle = color;
  ink.lineWidth = thick;
  ink.lineCap = "round";
  ink.beginPath();
  points.forEach(([x, y], i) => (i ? ink.lineTo(x, y) : ink.moveTo(x, y)));
  ink.stroke();
}

function dot(ink: Ink, color: string, x: number, y: number, wide: number, tall = wide): void {
  ink.fillStyle = color;
  ink.beginPath();
  ink.ellipse(x, y, wide, tall, 0, 0, TURN);
  ink.fill();
}

function wood(ink: Ink, box: Box): void {
  const { x, y, wide, high } = box;
  const isPlank = wide > high;
  filled(ink, box, "#c98d55", 3);
  inside(ink, box, 3, () => {
    for (const i of along(isPlank ? wide : high, 46)) {
      const at = i * 46 + chance(i) * 20;
      const [side, long] = [3 + chance(i + 9) * ((isPlank ? high : wide) - 6), 18 + chance(i + 5) * 20];
      line(ink, "#a96f3c", 1, isPlank ? [[x + at, y + side], [x + at + long, y + side]] : [[x + side, y + at], [x + side, y + at + long]]);
    }
    filled(ink, { x, y, wide, high: 2.5 }, "#e2ae78");
    filled(ink, { x, y: y + high - 2, wide, high: 2 }, "#a2683a");
  });
}

function grass(ink: Ink, box: Box): void {
  const { x, y, wide, high } = box;
  filled(ink, box, "#8a5a3c", 4);
  inside(ink, box, 4, () => {
    for (const i of along(wide * high, 420)) dot(ink, chance(i) > 0.5 ? "#a5744f" : "#6f4630", x + chance(i + 1) * wide, y + 7 + chance(i + 2) * (high - 7), 1.6);
    filled(ink, { x, y, wide, high: 5 }, "#5fae4b");
    for (const i of along(wide, 9)) dot(ink, "#5fae4b", x + i * 9 + 4, y + 5, 4.5, 2 + chance(i) * 2.5);
  });
  for (const i of along(wide - 8, 7)) {
    const at = x + 5 + i * 7;
    line(ink, chance(i) > 0.5 ? "#7cc95f" : "#4c9a3c", 1.6, [[at, y + 1], [at + (chance(i + 3) - 0.5) * 5, y - 2 - chance(i + 4) * 4]]);
  }
}

const BRICK = { long: 24, high: 9 } as const;
function stone(ink: Ink, box: Box): void {
  const { x, y, wide, high } = box;
  filled(ink, box, "#6f7480", 2);
  inside(ink, box, 2, () => {
    for (const row of along(high, BRICK.high)) for (const i of along(wide + BRICK.long * 1.5, BRICK.long)) {
      const from = x + i * BRICK.long - (row % 2) * (BRICK.long / 2);
      filled(ink, { x: from + 0.7, y: y + row * BRICK.high + 0.7, wide: BRICK.long - 1.4, high: BRICK.high - 1.4 }, ["#a4a9b4", "#9499a5", "#b1b6c0"][Math.floor(chance(row * 31 + i) * 3)]!, 1.5);
    }
  });
}

/** A cloud has no edges: it is all puffs. */
function cloud(ink: Ink, { x, y, wide, high }: Box): void {
  const isFlat = wide > high;
  const [long, thick] = isFlat ? [wide, high] : [high, wide];
  const count = Math.max(2, Math.round(long / 20));
  const puffs = (color: string, by: number, down: number): void => {
    for (let i = 0; i < count; i++) {
      const at = thick / 2 + ((long - thick) * i) / (count - 1);
      const size = thick * (0.62 + chance(i) * 0.3) + by;
      if (isFlat) dot(ink, color, x + at, y + size + down - by, size * 1.25, size);
      else dot(ink, color, x + thick / 2, y + at + down, size, size * 1.25);
    }
  };
  puffs("#b9cbe4", 1.5, 1);
  puffs("#ffffff", 0, 0);
  if (isFlat) filled(ink, { x: x + 4, y, wide: wide - 8, high: high * 0.7 }, "#ffffff", 5);
}

const SPRINKLES = ["#4f8ff7", "#ffd257", "#5fc27a", "#ffffff"] as const;
function candy(ink: Ink, box: Box): void {
  const { x, y, wide } = box;
  filled(ink, box, "#e8b27a", 5);
  inside(ink, box, 5, () => {
    filled(ink, { x, y, wide, high: 6 }, "#f58bb5");
    for (const i of along(wide, 13)) dot(ink, "#f58bb5", x + i * 13 + 6, y + 6, 6.6, 2 + chance(i) * 4);
    for (const i of along(wide, 11)) {
      const [at, tilt] = [x + 5 + i * 11, chance(i + 2) * 4 - 2];
      line(ink, SPRINKLES[i % SPRINKLES.length]!, 1.7, [[at - 1.5, y + 3 + tilt / 2], [at + 1.5, y + 3 - tilt / 2]]);
    }
  });
}

const PAINTS: Readonly<Record<Look, (ink: Ink, box: Box) => void>> = { wood, grass, stone, cloud, candy };

/** The light edge that the pets have too, and which a cloud needs no more than they do on white. */
const EDGE = 2;

/** All boxes of one thing. Their edge lies behind all of them, so that they are one piece. */
export function paintBoxes(ink: Ink, look: Look, boxes: readonly Box[]): void {
  if (look !== "cloud") for (const box of boxes) {
    ink.fillStyle = "#f6f1e7";
    block(ink, box, 4, EDGE);
    ink.fill();
  }
  for (const box of boxes) PAINTS[look](ink, box);
}

/** What a tower is held up by: rope round a pole, to scratch. */
export function paintPole(ink: Ink, box: Box): void {
  const { x, y, wide, high } = box;
  ink.fillStyle = "#f6f1e7";
  block(ink, box, 3, EDGE);
  ink.fill();
  filled(ink, box, "#d9b98a", 3);
  inside(ink, box, 3, () => {
    for (const i of along(high, 5)) line(ink, "#b8945f", 1, [[x - 1, y + i * 5 + 3], [x + wide + 1, y + i * 5]]);
  });
}
