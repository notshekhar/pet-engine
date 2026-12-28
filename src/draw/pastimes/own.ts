/** What only one kind has: the capybara's tub, and the koala's tree. */
import { fraction } from "../../engine/vectors";
import { type Parts, oval, plate, shade } from "../sticker";
import { drawThingFace } from "../thingFace";
import type { Drawing } from ".";

/** The rim of the tub, in cm: half as wide as it is, how high over the floor, and how much of an oval we see. */
const RIM = { wide: 20, high: 11, oval: 4.4 } as const;
/** The water is this much under it. */
const WATER = 1.6;

/** Whatever is behind the bather, and then the water it sits in, the front of the tub, the steam, and the orange. */
export const BATH: Drawing = {
  behind({ fill }) {
    fill("#8a5a35", oval(0, -RIM.high, RIM.wide, RIM.oval));
    fill("#5fb7c4", oval(0, -RIM.high + WATER, RIM.wide - 1.8, RIM.oval - 0.9));
  },
  before({ fill, line, detail }, { ink, head, t }) {
    fill(shade(ink, [-RIM.wide, 0, RIM.wide, 0], "#a86f41", "#d79a63", "#b57a49"), (one) => {
      one.ellipse(0, -RIM.high, RIM.wide, RIM.oval, 0, Math.PI, 0, true);
      one.lineTo(RIM.wide - 2.4, 0.4);
      one.quadraticCurveTo(0, 7.6, -RIM.wide + 2.4, 0.4);
      one.closePath();
    });
    detail(() => {
      drawWater(ink, t);
      drawStaves(ink);
      drawSteam(ink, t);
    });
    drawDuck({ fill, line, detail }, ink, t);
    // Between its ears.
    const [x, y] = [head[0] + 0.3, head[1] - 9.2];
    fill(shade(ink, [x - 2, y - 2, x + 2, y + 2], "#ffb347", "#f0811f"), oval(x, y, 2.5, 2.25));
    line("#4f8a3c", 0.7, (one) => { one.moveTo(x, y - 2.1); one.quadraticCurveTo(x + 1, y - 3.5, x + 2.2, y - 3.3); });
  },
};

/** It came with the tub. */
function drawDuck({ fill, detail }: Parts, ink: CanvasRenderingContext2D, t: number): void {
  ink.save();
  ink.translate(-13 + Math.sin(t * 0.7) * 1.6, -RIM.high + 0.6 + Math.sin(t * 1.9) * 0.35);
  ink.rotate(Math.sin(t * 1.9 + 1) * 0.1);
  fill("#ffd23f", (one) => { one.moveTo(-4.4, -3); one.quadraticCurveTo(-1.6, -2.4, 0, -2.8); one.bezierCurveTo(4, -3, 4, 1.4, 0, 1.4); one.bezierCurveTo(-3.4, 1.4, -4.2, 0, -4.4, -3); });
  fill("#ffd23f", oval(1.2, -4.6, 2.7));
  fill("#ff9a3c", oval(4, -4, 1.4, 0.7));
  detail(() => drawThingFace(ink, { x: 1.5, y: -5, size: 1, mood: "happy", t: t + 0.8 }));
  ink.restore();
}

/** The half of it in front of whoever sits there. */
function drawWater(ink: CanvasRenderingContext2D, t: number): void {
  const [wide, tall] = [RIM.wide - 1.8, RIM.oval - 0.9];
  ink.fillStyle = "rgb(110 196 210 / 0.86)";
  ink.beginPath();
  ink.ellipse(0, -RIM.high + WATER * 0.4, wide, tall, 0, Math.PI, 0, true);
  ink.quadraticCurveTo(0, -RIM.high - 1.6 + Math.sin(t * 1.6) * 0.3, -wide, -RIM.high + WATER * 0.4);
  ink.fill();
  ink.strokeStyle = "rgb(255 255 255 / 0.55)";
  ink.lineWidth = 0.4;
  for (const [at, far] of [[-7, 4], [6, 5]] as const) {
    ink.beginPath();
    ink.moveTo(at - far, -RIM.high + 1.7);
    ink.quadraticCurveTo(at, -RIM.high + 2.5 + Math.sin(t * 2 + at) * 0.3, at + far, -RIM.high + 1.7);
    ink.stroke();
  }
}

function drawStaves(ink: CanvasRenderingContext2D): void {
  ink.lineWidth = 0.35;
  ink.strokeStyle = "rgb(90 52 24 / 0.5)";
  for (let i = -3; i <= 3; i++) {
    const x = i * 5.2;
    const curve = Math.sqrt(1 - (x / RIM.wide) ** 2);
    ink.beginPath();
    ink.moveTo(x, -RIM.high + RIM.oval * curve + 0.6);
    ink.lineTo(x * 0.89, 0.4 + 3.2 * curve);
    ink.stroke();
  }
  ink.lineWidth = 1.1;
  ink.strokeStyle = "#e8c23f";
  ink.beginPath();
  ink.moveTo(-RIM.wide + 1.4, -4.6);
  ink.quadraticCurveTo(0, 2.6, RIM.wide - 1.4, -4.6);
  ink.stroke();
}

function drawSteam(ink: CanvasRenderingContext2D, t: number): void {
  ink.lineCap = "round";
  ink.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    const up = fraction(t * 0.28 + i / 4);
    const [x, y] = [[-15, 14, -10, 17][i]! + Math.sin(t * 1.3 + i) * 0.8, -RIM.high - 2 - up * 15];
    ink.strokeStyle = `rgb(255 255 255 / ${Math.sin(up * Math.PI) * 0.7})`;
    ink.beginPath();
    ink.moveTo(x, y);
    ink.bezierCurveTo(x - 2, y - 2, x + 2, y - 4, x, y - 6);
    ink.stroke();
  }
}

/** A trunk that goes up past its head, and a few long leaves. */
export const TREE: Drawing = {
  behind({ fill, line, detail }, { ink, t }) {
    const sways = Math.sin(t * 0.9) * 0.5;
    line("#b9a48c", 1.5, (one) => { one.moveTo(1, -35); one.quadraticCurveTo(5, -39, 11 + sways, -41); });
    line("#b9a48c", 1.3, (one) => { one.moveTo(0, -40); one.quadraticCurveTo(-4, -44, -9 + sways, -44); });
    for (const [x, y, turned] of [[12, -39, 1.2], [8, -42.5, 0.5], [14, -43, 0.3], [-10, -42, 1.9], [-7, -46, 2.6], [-12.5, -46, 2.9], [1, -50, 1.7], [4, -47, 0.9]] as const) fill(shade(ink, [x - 3, y, x + 3, y], "#7fa97a", "#5b8a63"), oval(x + sways, y, 4.2, 1.3, turned + sways * 0.05));
    fill(shade(ink, [-3, 0, 3.4, 0], "#efe4d2", "#d6c4ab", "#b39d83"), (one) => { one.moveTo(-3.6, 0.6); one.quadraticCurveTo(-2.4, -20, -1.7, -46); one.lineTo(1.5, -46); one.quadraticCurveTo(2.5, -20, 3.9, 0.6); one.closePath(); });
    detail(() => {
      ink.fillStyle = "rgb(140 112 84 / 0.45)";
      for (const [x, y, tall] of [[-1.4, -32, 5], [0.7, -24, 6], [-1.6, -13, 5], [1.2, -6, 4]] as const) {
        ink.beginPath();
        plate(x, y, 0.9, tall, 0.45)(ink);
        ink.fill();
      }
    });
  },
};
