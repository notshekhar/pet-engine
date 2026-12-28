import { type Cloud, isRaining } from "../../engine/surprises/cloud";
import { clamp, fraction, mix } from "../../engine/vectors";
import { type Camera, look } from "../camera";
import { glow, oval, shapeOf, sticker } from "../sticker";
import { type Mood, drawThingFace } from "../thingFace";
import type { GlassBox, Layer } from ".";
import { type Puff, drawPuffs } from "./puffs";

type Ink = CanvasRenderingContext2D;

const PUFFS: readonly Puff[] = [[-18, 3, 9.5], [-9, -4, 11.5], [5, -7, 13.5], [17, -1, 11], [24, 5, 7.5], [-25, 6, 7], [-6, 5, 11], [8, 5, 11.5]];
const DROPS = 16;
const DROP_COLORS = ["#5db4ff", "#83c8ff"] as const;
const RAINBOW = ["#ff7b84", "#ffb057", "#ffe36b", "#7fdc8c", "#62b8ff", "#a98bff"] as const;
/** Where the rainbow stands on the floor there is a white puff at either end, in cm from its middle. */
const RAINBOW_END = 40;
const FLASH_FOR = 0.35;

export function cloudBox({ x, y, floor }: Cloud, camera: Camera): GlassBox {
  const [, middle] = look(camera, [x, y, 0]);
  const [, bottom] = look(camera, [x, floor, 0]);
  return { left: x - 52, right: x + 52, top: middle - 36, bottom: bottom + 6 };
}

export function drawCloud(ink: Ink, cloud: Cloud, camera: Camera, layer: Layer): void {
  const [x, y] = look(camera, [cloud.x, cloud.y, 0]);
  const [, floor] = look(camera, [cloud.x, cloud.floor, 0]);
  const isBehind = layer === "behind";
  if (isBehind && cloud.sun) drawRainbow(ink, x, floor, cloud.sun);
  if (isRaining(cloud)) drawRain(ink, cloud, x, y, floor, isBehind);
  if (isBehind) return;
  if (cloud.flash < FLASH_FOR) drawBolt(ink, x, y, floor, 1 - cloud.flash / FLASH_FOR);
  drawBody(ink, cloud, x, y);
  ink.globalAlpha = 1;
}

/** It means it. Afterwards it is sorry. */
const moodOf = ({ sun, dark, flash }: Cloud): Mood => (flash < FLASH_FOR ? "amazed" : sun > 0.2 ? "glad" : dark > 0.35 ? "grumpy" : "happy");

function drawBody(ink: Ink, cloud: Cloud, x: number, y: number): void {
  const { dark, t, flash } = cloud;
  const between = (white: readonly number[], black: readonly number[]): string => `rgb(${white.map((part, i) => Math.round(mix(part, black[i]!, dark))).join(" ")})`;
  sticker(ink, (parts) => {
    const puffs = PUFFS.map(([dx, dy, wide], i): Puff => [x + dx + Math.sin(t * 1.1 + i * 2) * 0.8, y + dy, wide * (1 + Math.sin(t * 2.2 + i) * 0.02)]);
    drawPuffs(parts, puffs, between([208, 220, 246], [94, 108, 158]), between([255, 255, 255], [138, 153, 203]));
    parts.detail(() => {
      if (flash < FLASH_FOR) glow(ink, x, y, 26, "255 250 210", 1 - flash / FLASH_FOR);
      drawThingFace(ink, { x: x - 1, y: y - 1.5, size: 4.6, mood: moodOf(cloud), t });
    });
  });
}

/** Pointed at the top and fat below. */
const drop = (x: number, y: number, size: number) => (ink: Ink): void => {
  ink.moveTo(x, y - size * 2.1);
  ink.bezierCurveTo(x + size * 0.4, y - size, x + size, y - size * 0.5, x + size, y + size * 0.1);
  ink.bezierCurveTo(x + size, y + size * 1.4, x - size, y + size * 1.4, x - size, y + size * 0.1);
  ink.bezierCurveTo(x - size, y - size * 0.5, x - size * 0.4, y - size, x, y - size * 2.1);
};

function drawRain(ink: Ink, { t }: Cloud, x: number, y: number, floor: number, isBehind: boolean): void {
  sticker(ink, ({ fill, detail }) => {
    for (let i = 0; i < DROPS; i++) {
      if (i % 2 === 0 !== isBehind) continue;
      const across = x + (fraction(i * 0.618) - 0.5) * 48;
      // In no order, or the drops make slanted rows.
      const fallen = fraction(t * (1.35 + (i % 5) * 0.13) + Math.sin(i * 12.9898) * 437.5);
      if (fallen < 0.86) fill(DROP_COLORS[i % 2]!, drop(across, mix(y + 9, floor, fallen / 0.86), 1.6 + (i % 3) * 0.22));
      else detail(() => drawSplash(ink, across, floor, (fallen - 0.86) / 0.14));
    }
  });
}

/** Two beads that jump up, and a ring. */
function drawSplash(ink: Ink, x: number, floor: number, part: number): void {
  ink.globalAlpha = 1 - part;
  ink.fillStyle = ink.strokeStyle = DROP_COLORS[0];
  ink.lineWidth = 0.7;
  ink.beginPath();
  oval(x, floor, 1 + part * 4, 0.4 + part * 0.9)(ink);
  ink.stroke();
  for (const side of [-1, 1]) {
    ink.beginPath();
    oval(x + side * (1 + part * 3.4), floor - 1 - Math.sin(part * Math.PI) * 3.4, 0.75)(ink);
    ink.fill();
  }
}

function drawBolt(ink: Ink, x: number, y: number, floor: number, strength: number): void {
  ink.globalAlpha = clamp(strength * 1.6, 0, 1);
  const [a, b] = [mix(y + 6, floor, 0.42), mix(y + 6, floor, 0.5)];
  sticker(ink, ({ fill }) => fill("#ffe36b", shapeOf([x + 15, y + 6], [x + 9, b], [x + 14, b - 1], [x + 7, floor], [x + 22, a], [x + 16.5, a], [x + 21, y + 6])));
  ink.globalAlpha = 1;
}

function drawRainbow(ink: Ink, x: number, floor: number, part: number): void {
  ink.lineCap = "butt";
  ink.lineWidth = 2.5;
  RAINBOW.forEach((color, i) => {
    ink.globalAlpha = 0.9 * part;
    ink.strokeStyle = color;
    ink.beginPath();
    ink.arc(x, floor + 1, 46 - i * 2.3, Math.PI, Math.PI * (1 + part));
    ink.stroke();
  });
  ink.globalAlpha = 1;
  sticker(ink, (parts) => {
    for (const side of part > 0.95 ? [-1, 1] : [-1]) {
      const at = x + side * RAINBOW_END;
      drawPuffs(parts, [[at - 5, floor, 4.2 * part], [at + 5, floor, 4 * part], [at, floor - 2.6, 5.6 * part]], "#d5e0f8", "#ffffff");
    }
  });
}
