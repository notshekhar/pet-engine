/** What the tornado took along on its way here: leaves, and somebody's things. */
import type { Tornado } from "../../engine/surprises/tornado";
import { fraction } from "../../engine/vectors";
import { lines, oval, plate, shapeOf, sticker } from "../sticker";
import { drawThingFace } from "../thingFace";
import { FLAT, type Spot, wideAt } from "./tornadoShape";

type Ink = CanvasRenderingContext2D;

const LEAVES = ["#8fcf6a", "#ffb45e", "#e88a5a", "#a8d977"] as const;
const LEAF_COUNT = 12;

/** A cow. There is always a cow. This one has the time of its life. */
function drawCow(ink: Ink, t: number): void {
  sticker(ink, ({ fill, line, detail }) => {
    for (const [i, x] of [-4, -1.8, 1.4, 3.4].entries()) line("#efe6da", 1.7, lines([x, 2], [x + Math.sin(t * 11 + i * 1.7) * 1.5, 6.2]));
    line("#efe6da", 0.7, (one) => { one.moveTo(-6, -1); one.quadraticCurveTo(-9, -2, -8.6 + Math.sin(t * 9), -5); });
    fill("#ffffff", oval(-0.6, 0, 6.2, 4));
    for (const side of [-1, 1]) {
      fill("#ffe3a8", oval(6 + side * 2, -6.6, 0.8, 1.3, side * 0.4));
      fill("#4a4152", oval(6 + side * 4.1, -4.6, 1.7, 0.95, side * 0.4));
    }
    fill("#ffffff", oval(6, -2.8, 4, 3.8));
    fill("#ffb3bf", oval(6, -0.6, 2.7, 1.7));
    detail(() => {
      ink.fillStyle = "#4a4152";
      for (const path of [oval(-3.4, -1.1, 1.9, 1.5), oval(0.4, 1.4, 1.5, 1)]) {
        ink.beginPath();
        path(ink);
        ink.fill();
      }
      drawThingFace(ink, { x: 6, y: -2.9, size: 1.7, mood: "glad", t });
    });
  });
}

/** A traffic cone that did not see this coming. */
function drawCone(ink: Ink, t: number): void {
  sticker(ink, ({ fill, detail }) => {
    fill("#f0642f", plate(-5.4, 3.4, 10.8, 2.4, 1.1));
    fill("#ff8a45", shapeOf([-4, 3.6], [-1.1, -6.4], [1.1, -6.4], [4, 3.6]));
    detail(() => {
      ink.fillStyle = "#ffffff";
      ink.beginPath();
      shapeOf([-1.75, -4.2], [-1.2, -6], [1.2, -6], [1.75, -4.2])(ink);
      ink.fill();
      drawThingFace(ink, { x: 0, y: -0.7, size: 1.35, mood: "amazed", t });
    });
  });
}

/** Somebody's house, and it is no longer in Kansas. */
function drawHouse(ink: Ink, t: number): void {
  sticker(ink, ({ fill, detail }) => {
    fill("#b86a5a", plate(2.2, -8.4, 2.2, 4.4, 0.4));
    fill("#fff0d4", plate(-4.8, -3, 9.6, 8.4, 1));
    fill("#ff7787", shapeOf([-6.6, -2.4], [0, -8.2], [6.6, -2.4]));
    detail(() => {
      ink.fillStyle = "#8f6340";
      ink.beginPath();
      plate(-1.3, 2.4, 2.6, 3, 0.9)(ink);
      ink.fill();
      drawThingFace(ink, { x: 0, y: -0.4, size: 1.6, mood: "dizzy", t });
    });
  });
}

const BIG_JUNK = [drawCow, drawCone, drawHouse] as const;
/** They are drawn small, and shown this much larger. */
const LARGER = 1.7;

export function drawJunk(ink: Ink, tornado: Tornado, spot: Spot, isBehind: boolean): void {
  const { t, high } = tornado;
  const round = (up: number, speed: number, begin: number, out: number, draw: (turn: number) => void): void => {
    const turn = tornado.way * t * speed + begin;
    if (Math.sin(turn) < 0 !== isBehind) return;
    const [x, y] = spot(up);
    const far = wideAt(up) * out;
    ink.save();
    ink.globalAlpha = 1;
    ink.translate(x + Math.cos(turn) * far, y + Math.sin(turn) * far * FLAT);
    draw(turn);
    ink.restore();
  };
  for (let i = 0; i < LEAF_COUNT; i++) {
    const up = fraction(i * 0.618 + t * 0.09) * high * 0.86;
    round(up, 6.5 / (1 + up / 120), i * 2.4, 1.15 + fraction(i * 0.77) * 0.45, (turn) => {
      ink.rotate(turn * 1.7 + i);
      ink.fillStyle = "#f3f2ec";
      ink.beginPath();
      oval(0, 0, 2.5, 1.6)(ink);
      ink.fill();
      ink.fillStyle = LEAVES[i % LEAVES.length]!;
      ink.beginPath();
      oval(0, 0, 1.9, 1)(ink);
      ink.fill();
    });
  }
  BIG_JUNK.forEach((draw, i) => {
    const up = high * (0.42 + i * 0.19) + Math.sin(t * 1.4 + i * 2) * 9;
    round(up, 2.9 - i * 0.35, i * 2.3, 1.18, (turn) => {
      ink.rotate(Math.sin(turn * 0.8 + i) * 0.9 + t * (i - 1) * 0.8);
      ink.scale(LARGER, LARGER);
      draw(ink, t);
    });
  });
}
