/** Logs in a ring of stones, and a fire that would like the marshmallow for itself. */
import { clamp, fraction, mix } from "../../engine/vectors";
import { type Parts, glow, lines, oval, shade } from "../sticker";
import { drawThingFace, heart } from "../thingFace";
import type { Drawing, Moment } from ".";

type Ink = CanvasRenderingContext2D;

/** Half as wide as the fire, and how high its tip is, in cm. */
const FIRE = { wide: 7.6, tall: 20 } as const;
/** The pet's sheet ends 25 cm behind the fire: the light must be gone by then. */
const LIGHT = 24;
const STONES = [[-9.6, 2.5, "#a9a3b8"], [-5.6, 2.9, "#c3bdd0"], [-0.9, 2.6, "#989fb5"], [3.6, 3, "#bab4c8"], [8.4, 2.7, "#a39db2"]] as const;
const SPARKS = 7;

export const CAMPFIRE: Drawing = {
  behind({ detail }, { ink, t }) {
    const flicker = 0.6 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.03;
    detail(() => {
      glow(ink, 0, -11, LIGHT, "255 170 70", flicker);
      ink.scale(1, 0.22);
      glow(ink, 0, 4, LIGHT, "255 150 50", flicker);
    });
  },
  before(parts, moment) {
    const { ink, t, prop: { done } } = moment;
    drawLogs(parts);
    parts.fill(shade(ink, [0, -FIRE.tall, 0, 0], "#ff5a4a", "#ff7e33", "#ffa52e"), flame(FIRE.wide, FIRE.tall, t));
    parts.detail(() => {
      drawHeart(ink, t);
      // It has nothing else on its mind, and it is glad for the pet too.
      drawThingFace(ink, { x: 0.8 + Math.sin(t * 4.5) * 0.35, y: -7.4 + Math.sin(t * 9) * 0.25, size: 2.35, mood: done >= 1 ? "glad" : "hungry", t });
    });
    drawStones(parts);
    drawMarshmallow(parts, moment);
    parts.detail(() => drawSparks(ink, t));
  },
};

/** One soft body with three tongues, and each of them licks in its own time. */
const flame = (wide: number, tall: number, t: number) => (ink: Ink): void => {
  const sway = Math.sin(t * 5.1) * wide * 0.2 + Math.sin(t * 11.3) * wide * 0.08;
  const top = -tall * (1 + Math.sin(t * 8.3) * 0.07);
  const [left, right] = [-tall * (0.68 + Math.sin(t * 7.1) * 0.07), -tall * (0.6 + Math.sin(t * 9.7 + 2) * 0.08)];
  ink.moveTo(0, 0);
  ink.bezierCurveTo(-wide * 1.3, 0.2, -wide * 1.35, -tall * 0.36, -wide * 0.82 + sway * 0.5, left);
  ink.quadraticCurveTo(-wide * 0.62, -tall * 0.52, -wide * 0.4, -tall * 0.6);
  ink.bezierCurveTo(-wide * 0.42, -tall * 0.82, sway - wide * 0.1, -tall * 0.82, sway + wide * 0.12, top);
  ink.bezierCurveTo(sway + wide * 0.42, -tall * 0.84, wide * 0.5, -tall * 0.72, wide * 0.5, -tall * 0.5);
  ink.quadraticCurveTo(wide * 0.74, -tall * 0.48, wide * 0.86 + sway * 0.4, right);
  ink.bezierCurveTo(wide * 1.38, -tall * 0.32, wide * 1.25, 0.2, 0, 0);
};

/** The hot middle of it. */
function drawHeart(ink: Ink, t: number): void {
  for (const [part, color] of [[0.76, "#ffc23d"], [0.58, "#ffe57a"]] as const) {
    ink.fillStyle = color;
    ink.beginPath();
    flame(FIRE.wide * part, FIRE.tall * part * 0.92, t * 1.1 + part)(ink);
    ink.fill();
  }
}

function drawLogs({ line, fill }: Parts): void {
  for (const side of [-1, 1]) {
    line(side < 0 ? "#8a5836" : "#9b6540", 3.6, lines([side * 10.4, -1.4], [side * -3, -3.2]));
    fill("#f0cf9c", oval(side * 10.9, -1.4, 1.25, 1.75));
    fill("#c98f5c", oval(side * 10.9, -1.4, 0.55, 0.85));
  }
}

function drawStones({ fill, detail }: Parts): void {
  for (const [x, wide, color] of STONES) fill(color, oval(x, 0.3, wide, wide * 0.62));
  detail((ink) => {
    ink.fillStyle = "rgb(255 236 200 / 0.6)";
    for (const [x, wide] of STONES) {
      ink.beginPath();
      oval(x - wide * 0.15, -0.5, wide * 0.5, 0.4)(ink);
      ink.fill();
    }
  });
}

/** Over the fire until it is done, and then in the pet's mouth. The browner it gets, the less it likes it. */
function drawMarshmallow({ fill, line, detail }: Parts, { ink, t, paw, prop: { done } }: Moment): void {
  const isEaten = done >= 1;
  const [x, y] = isEaten ? [paw[0] + 2, paw[1] - 4] : [-9.2, -13.6 + Math.sin(t * 1.7) * 0.6];
  line("#8a6a45", 0.8, lines([paw[0] - 2, paw[1] + 1.6], [x, y]));
  const brown = clamp(done * 1.2, 0, 1);
  const toast = `rgb(${[mix(255, 222, brown), mix(250, 158, brown), mix(244, 98, brown)].map(Math.round).join(" ")})`;
  fill(shade(ink, [0, y - 2.4, 0, y + 2.4], "#fffaf2", toast), (one) => one.roundRect(x - 2.7, y - 2.4, 5.4, 4.8, 1.6));
  detail(() => drawThingFace(ink, { x, y: y - 0.3, size: 1.05, mood: isEaten ? "amazed" : done > 0.6 ? "grumpy" : "happy", t: t + 1 }));
}

/** They dance up, and every third is a heart. */
function drawSparks(ink: Ink, t: number): void {
  for (let i = 0; i < SPARKS; i++) {
    const up = fraction(t * 0.42 + i * 0.618);
    const [x, y, size] = [Math.sin(i * 2.1 + t * 2) * (3 + up * 5), -FIRE.tall * 0.8 - up * 17, 0.95 * (1 - up * 0.45)];
    ink.globalAlpha = Math.min(1, (1 - up) * 1.6);
    ink.fillStyle = i % 3 ? "#ffc845" : "#ff6f7d";
    ink.beginPath();
    (i % 3 ? oval(x, y, size) : heart(x, y, size * 1.2))(ink);
    ink.fill();
  }
  ink.globalAlpha = 1;
}
