/** A small face for things: the fire, the cloud, a flower, a boot. Whatever comes along here is somebody. */
import { lines, oval } from "./sticker";

type Ink = CanvasRenderingContext2D;
export type Mood = "happy" | "glad" | "asleep" | "grumpy" | "dizzy" | "amazed" | "hungry";

export interface ThingFace {
  readonly x: number;
  readonly y: number;
  /** From the middle to each eye, in cm. All the rest goes by it. */
  readonly size: number;
  readonly mood: Mood;
  readonly t: number;
  readonly color?: string;
}

const FACE_INK = "#33263a";
const CHEEK_INK = "rgb(255 110 130 / 0.5)";
const TONGUE_INK = "#ff7d8f";
/** Seconds from one blink to the next, and how long it is shut. */
const BLINKS = { every: 3.3, for: 0.13 } as const;

export function drawThingFace(ink: Ink, { x, y, size, mood, t, color = FACE_INK }: ThingFace): void {
  ink.save();
  ink.translate(x, y);
  ink.scale(size, size);
  ink.lineCap = "round";
  ink.lineWidth = 0.24;
  ink.strokeStyle = color;
  for (const side of [-1, 1]) {
    fill(ink, CHEEK_INK, oval(side * 1.62, 0.62, 0.46, 0.3));
    ink.save();
    ink.translate(side, 0);
    EYES[mood](ink, color, side, t);
    ink.restore();
  }
  MOUTHS[mood](ink, color, t);
  ink.restore();
}

function fill(ink: Ink, color: string, path: (ink: Ink) => void): void {
  ink.fillStyle = color;
  ink.beginPath();
  path(ink);
  ink.fill();
}

function stroke(ink: Ink, path: (ink: Ink) => void): void {
  ink.beginPath();
  path(ink);
  ink.stroke();
}

type Eye = (ink: Ink, color: string, side: number, t: number) => void;

const openEye = (large: number): Eye => (ink, color, _side, t) => {
  if (t % BLINKS.every > BLINKS.every - BLINKS.for) return stroke(ink, lines([-0.36, 0.1], [0.36, 0.1]));
  fill(ink, color, oval(0, 0, 0.44 * large, 0.56 * large));
  fill(ink, "#ffffff", oval(-0.14, -0.2 * large, 0.17 * large));
  fill(ink, "#ffffff", oval(0.15, 0.22 * large, 0.08 * large));
};
/** Shut, and curved up when it laughs or down when it sleeps. */
const shutEye = (up: number): Eye => (ink) => stroke(ink, (one) => { one.moveTo(-0.42, 0.18 * up); one.quadraticCurveTo(0, -0.5 * up, 0.42, 0.18 * up); });

const grumpyEye: Eye = (ink, color, side, t) => {
  openEye(0.92)(ink, color, side, t);
  stroke(ink, lines([side * 0.62, -1.02], [side * -0.42, -0.6]));
};

const SPIRAL = Array.from({ length: 15 }, (_, i) => ({ turn: i * 0.85, far: 0.06 + i * 0.041 }));
const dizzyEye: Eye = (ink, _color, side, t) => {
  fill(ink, "#ffffff", oval(0, 0, 0.78));
  ink.save();
  ink.lineWidth = 0.15;
  stroke(ink, lines(...SPIRAL.map(({ turn, far }) => [Math.cos(side * turn + t * 7) * far, Math.sin(side * turn + t * 7) * far] as const)));
  ink.restore();
};

const EYES: Record<Mood, Eye> = {
  happy: openEye(1), hungry: openEye(1.12), amazed: openEye(1.3), glad: shutEye(1), asleep: shutEye(-1), grumpy: grumpyEye, dizzy: dizzyEye,
};

type Mouth = (ink: Ink, color: string, t: number) => void;

const smile: Mouth = (ink) => stroke(ink, (one) => { one.moveTo(-0.34, 0.6); one.quadraticCurveTo(0, 0.98, 0.34, 0.6); });
const laugh = (wide: number): Mouth => (ink, color, t) => {
  const deep = 1.35 + Math.sin(t * 5) * 0.08;
  fill(ink, color, (one) => { one.moveTo(-wide, 0.52); one.quadraticCurveTo(0, 0.7, wide, 0.52); one.bezierCurveTo(wide, deep, -wide, deep, -wide, 0.52); });
  fill(ink, TONGUE_INK, oval(0, 0.98, wide * 0.5, 0.15));
};

const MOUTHS: Record<Mood, Mouth> = {
  happy: smile,
  glad: laugh(0.52),
  asleep: (ink, color, t) => fill(ink, color, oval(0, 0.75, 0.13 + Math.sin(t * 1.8) * 0.05)),
  grumpy: (ink) => stroke(ink, (one) => { one.moveTo(-0.38, 0.95); one.quadraticCurveTo(0, 0.55, 0.38, 0.95); }),
  dizzy: (ink, _color, t) => stroke(ink, (one) => { one.moveTo(-0.6, 0.98); one.bezierCurveTo(-0.2, 0.6 + Math.sin(t * 6) * 0.1, 0.2, 1.4, 0.6, 0.98); }),
  amazed: (ink, color) => fill(ink, color, oval(0, 0.98, 0.24, 0.32)),
  hungry(ink, color, t) {
    laugh(0.5)(ink, color, t);
    // It licks its lips.
    fill(ink, TONGUE_INK, oval(-0.42 + Math.sin(t * 4) * 0.12, 0.98, 0.17, 0.3, 0.5));
  },
};

/** A heart whose middle is here. */
export const heart = (x: number, y: number, size: number) => (ink: Ink): void => {
  ink.moveTo(x, y + size);
  ink.bezierCurveTo(x - size * 2, y - size * 0.3, x - size * 0.8, y - size * 1.3, x, y - size * 0.4);
  ink.bezierCurveTo(x + size * 0.8, y - size * 1.3, x + size * 2, y - size * 0.3, x, y + size);
};

/** A star with round corners is one with a round line in its own colour: this is the shape of it. */
export const star = (x: number, y: number, size: number, turned = 0) => (ink: Ink): void => {
  lines(...Array.from({ length: 10 }, (_, i) => {
    const [turn, far] = [turned + (i / 10) * Math.PI * 2 - Math.PI / 2, i % 2 ? size * 0.52 : size];
    return [x + Math.cos(turn) * far, y + Math.sin(turn) * far] as const;
  }))(ink);
  ink.closePath();
};
