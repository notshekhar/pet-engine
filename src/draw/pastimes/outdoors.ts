import { fraction, mix } from "../../engine/vectors";
import { type Parts, lines, oval, plate, shade } from "../sticker";
import { drawThingFace, star } from "../thingFace";
import type { Drawing } from ".";

type Ink = CanvasRenderingContext2D;

const WHEEL = 2.3;

/** The deck is where its paws are, and the wheels go round as far as it has rolled. */
export const SKATEBOARD: Drawing = {
  behind({ fill, line, detail }, { ink, prop: { x, v }, t }) {
    for (const at of [-9, 9]) fill("#ffd34f", oval(at, -0.6, WHEEL));
    line(shade(ink, [0, -5, 0, -1.4], "#ff8a94", "#e94f6b"), 2.6, (one) => { one.moveTo(-15.6, -5); one.quadraticCurveTo(-13, -2.8, -10, -2.8); one.lineTo(10, -2.8); one.quadraticCurveTo(13, -2.8, 15.6, -5); });
    detail(() => {
      for (const at of [-9, 9]) drawHub(ink, at, Math.abs(x) / WHEEL);
      ink.fillStyle = "#fff3c4";
      ink.beginPath();
      star(0, -2.7, 1.2)(ink);
      ink.fill();
      drawSpeed(ink, Math.abs(v), t);
    });
  },
};

function drawHub(ink: Ink, at: number, turned: number): void {
  ink.fillStyle = "#ffffff";
  ink.beginPath();
  oval(at, -0.6, 1.1)(ink);
  ink.fill();
  ink.fillStyle = "#e09a2b";
  ink.beginPath();
  oval(at + Math.cos(turned) * 1.6, -0.6 + Math.sin(turned) * 1.6, 0.36)(ink);
  ink.fill();
}

/** Small lines behind it once it goes fast, in cm a second. */
const FAST = 45;
function drawSpeed(ink: Ink, speed: number, t: number): void {
  if (speed < FAST) return;
  ink.lineWidth = 0.9;
  ink.strokeStyle = `rgb(255 255 255 / ${Math.min(0.85, (speed - FAST) / 40)})`;
  for (let i = 0; i < 3; i++) {
    const from = -19 - fraction(t * 3 + i * 0.4) * 6;
    ink.beginPath();
    lines([from, -2 - i * 5], [from - 6 + i, -2 - i * 5])(ink);
    ink.stroke();
  }
}

const STARS = [[-23, -40], [-13, -47], [2, -39], [22, -45], [-30, -33], [9, -49]] as const;

/** On three legs, under a moon that sleeps, and one of the stars falls. */
export const TELESCOPE: Drawing = {
  behind(parts, { ink, t, prop: { done } }) {
    parts.detail(() => {
      STARS.forEach(([x, y], i) => {
        const size = 1.5 + Math.sin(t * 3 + i * 2) * 0.55;
        ink.fillStyle = "#ffe07a";
        ink.beginPath();
        star(x, y, size, Math.sin(t + i) * 0.3)(ink);
        ink.fill();
      });
      if (done > 0 && done < 1) drawFallingStar(ink, done, t);
    });
    drawMoon(parts, t);
  },
  before({ fill, line, detail }, { ink }) {
    for (const [x, color] of [[-5.4, "#a87850"], [0.6, "#8f6340"], [6.4, "#a87850"]] as const) line(color, 1.3, lines([0, -12], [x, 0.4]));
    ink.save();
    ink.translate(0, -13);
    ink.rotate(-0.62);
    fill(shade(ink, [0, -2.8, 0, 2.8], "#93a6f2", "#5566bd"), plate(-7.4, -2.5, 15.4, 5, 1.6));
    fill("#ffc94d", plate(6.4, -3.4, 4, 6.8, 1.4));
    fill("#3d4a92", plate(-10, -1.6, 3.4, 3.2, 1));
    detail(() => {
      ink.fillStyle = "rgb(255 255 255 / 0.45)";
      ink.beginPath();
      plate(-5.6, -1.7, 10.6, 1, 0.5)(ink);
      ink.fill();
      ink.fillStyle = "#ffe07a";
      ink.beginPath();
      star(0, 0.7, 1.2)(ink);
      ink.fill();
    });
    ink.restore();
    fill("#ffc94d", oval(0, -12, 1.5));
  },
};

function drawMoon({ fill, detail }: Parts, t: number): void {
  const [x, y] = [13, -38 + Math.sin(t * 0.8) * 0.8];
  fill("#ffe89a", oval(x, y, 5.6));
  detail((ink) => {
    ink.fillStyle = "#f6d06c";
    for (const [dx, dy, wide] of [[-3, -3, 1], [2.9, 3, 1.2], [3.6, -2.4, 0.7]] as const) {
      ink.beginPath();
      oval(x + dx, y + dy, wide)(ink);
      ink.fill();
    }
    drawThingFace(ink, { x: x - 0.3, y: y - 0.2, size: 1.7, mood: "asleep", t });
  });
}

function drawFallingStar(ink: Ink, done: number, t: number): void {
  const [x, y] = [mix(-26, 26, done), mix(-49, -30, done)];
  ink.strokeStyle = shade(ink, [x - 17, y - 6.2, x, y], "rgb(255 224 122 / 0)", "#ffe07a");
  ink.lineWidth = 2.6;
  ink.beginPath();
  lines([x - 17, y - 6.2], [x, y])(ink);
  ink.stroke();
  ink.fillStyle = "#ffd23f";
  ink.beginPath();
  star(x, y, 3.8, t * 5)(ink);
  ink.fill();
  drawThingFace(ink, { x, y: y - 0.2, size: 0.95, mood: "amazed", t });
}

/** A sunshade, a towel, and a crab that would like to lie there too. */
export const SUNBATHE: Drawing = {
  behind(parts, { ink }) {
    parts.line("#f1e4cb", 1.4, lines([-15, 0], [-10.4, -29]));
    ink.save();
    ink.translate(-10, -25);
    ink.rotate(0.16);
    drawShade(parts);
    ink.restore();
    parts.fill("#5ccac5", plate(-21, -1.6, 42, 3.2, 1.4));
    parts.detail(() => {
      ink.fillStyle = "#f4fbfa";
      for (const x of [-17, -10, 8, 15]) ink.fillRect(x, -1.6, 2.6, 3.2);
    });
  },
  before(parts, { ink, t }) {
    ink.save();
    ink.translate(31 + Math.sin(t * 0.9) * 3, -2.2 - Math.abs(Math.sin(t * 9)) * 0.4);
    drawCrab(parts, t);
    ink.restore();
  },
};

/** Its stripes are half ovals, one in the other: that is how it is round. */
function drawShade({ fill, detail }: Parts): void {
  const half = (wide: number) => (ink: Ink): void => {
    ink.ellipse(0, 0, wide, 14, 0, Math.PI, 0);
    ink.closePath();
  };
  fill("#ff6f7d", oval(0, -14.4, 1.3));
  for (const at of [-14.7, -4.9, 4.9, 14.7]) fill(Math.abs(at) > 10 ? "#ff6f7d" : "#fff4e2", oval(at, 0, 4.9, 1.7));
  fill("#ff6f7d", half(19.6));
  detail((ink) => {
    for (const [wide, color] of [[13.4, "#fff4e2"], [5.4, "#ff6f7d"]] as const) {
      ink.fillStyle = color;
      ink.beginPath();
      half(wide)(ink);
      ink.fill();
    }
    ink.fillStyle = "rgb(255 255 255 / 0.35)";
    ink.beginPath();
    oval(-10.5, -7.6, 3.4, 1.3, -0.85)(ink);
    ink.fill();
  });
}

function drawCrab({ fill, line, detail }: Parts, t: number): void {
  for (const side of [-1, 1]) {
    for (const leg of [0, 1]) line("#e8563f", 0.7, lines([side * (2 + leg), 0.8], [side * (3.6 + leg * 1.2), 2.4 - Math.max(0, Math.sin(t * 18 + leg * 3 + side)) * 0.9]));
    const claw = [side * 5, -3.4 - Math.sin(t * 5 + side) * 1] as const;
    line("#ff6f52", 0.9, lines([side * 2.8, -0.4], claw));
    fill("#ff6f52", (ink) => { ink.moveTo(...claw); ink.arc(claw[0], claw[1], 1.7, -Math.PI / 2 + 0.45, Math.PI * 1.5 - 0.45); ink.closePath(); });
  }
  fill("#ff6f52", oval(0, 0, 3.9, 2.8));
  detail((ink) => drawThingFace(ink, { x: 0, y: -0.7, size: 1.3, mood: "happy", t }));
}
