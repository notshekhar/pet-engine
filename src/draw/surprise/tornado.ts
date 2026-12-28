import type { Tornado } from "../../engine/surprises/tornado";
import { fraction } from "../../engine/vectors";
import type { Camera } from "../camera";
import { glow, oval, shade, shapeOf, sticker } from "../sticker";
import { drawThingFace } from "../thingFace";
import type { GlassBox, Layer } from ".";
import { type Puff, drawPuffs } from "./puffs";
import { drawJunk } from "./tornadoJunk";
import { type Spot, spotOf, wideAt } from "./tornadoShape";

type Ink = CanvasRenderingContext2D;

/** It is a pile of soft rings, small ones below. */
const RINGS = 12;
const RING_COLORS = [["#c3cffb", "#93a5ec"], ["#a9b9f5", "#7d90e0"]] as const;
/** How fast its lines go round, in radians a second. */
const TURNS = 8.5;
/** Its face is this far up. */
const FACE_AT = 0.5;
/** Seconds from one lightning in its cloud to the next. */
const LIGHTNING_EVERY = 2.7;
const LIGHTNING_FOR = 0.34;

const CLOUD = { wide: 1.75, tall: 42 } as const;

export function tornadoBox(tornado: Tornado, camera: Camera): GlassBox {
  const spot = spotOf(tornado, camera);
  const [foot, bottom] = spot(0);
  const [mouth, top] = spot(tornado.high);
  const reach = wideAt(tornado.high) * CLOUD.wide + 14;
  return { left: Math.min(foot, mouth) - reach, right: Math.max(foot, mouth) + reach, top: top - CLOUD.tall, bottom: bottom + 9 };
}

export function drawTornado(ink: Ink, tornado: Tornado, camera: Camera, layer: Layer): void {
  const spot = spotOf(tornado, camera);
  const isBehind = layer === "behind";
  const rings = ringsOf(tornado, spot);
  ink.lineCap = ink.lineJoin = "round";
  if (isBehind) {
    drawBody(ink, rings, tornado);
    drawFace(ink, tornado, spot);
    drawJunk(ink, tornado, spot, true);
  } else {
    drawWind(ink, rings, tornado, 0.5);
    drawJunk(ink, tornado, spot, false);
    drawFoot(ink, tornado, spot);
    drawCloud(ink, tornado, spot);
  }
  ink.globalAlpha = 1;
}

interface Ring {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly tall: number;
}

/** They wobble one after the other, like a jelly. */
function ringsOf({ t, high }: Tornado, spot: Spot): readonly Ring[] {
  const heightOf = (i: number): number => high * (i / (RINGS - 1)) ** 1.35;
  return Array.from({ length: RINGS }, (_, i) => {
    const up = heightOf(i);
    const [x, y] = spot(up);
    const wide = wideAt(up);
    return { x: x + Math.sin(t * 6.5 - i * 0.9) * wide * 0.13, y, wide, tall: (heightOf(i + 1) - up) * 0.62 + 2 };
  });
}

function drawBody(ink: Ink, rings: readonly Ring[], tornado: Tornado): void {
  sticker(ink, ({ fill }) => rings.forEach(({ x, y, wide, tall }, i) => fill(shade(ink, [x - wide, 0, x + wide, 0], RING_COLORS[i % 2]![1], RING_COLORS[i % 2]![0], RING_COLORS[i % 2]![1]), oval(x, y, wide, tall))));
  drawWind(ink, rings, tornado, 0.75);
}

/** White lines that run round it, one or two on each ring. */
function drawWind(ink: Ink, rings: readonly Ring[], { t, way }: Tornado, strength: number): void {
  rings.forEach(({ x, y, wide, tall }, i) => {
    // From one side to the other in front, and then it is gone behind it.
    const at = fraction((way * t * TURNS) / (Math.PI * 2) + i * 0.37);
    const [from, to] = way > 0 ? [Math.PI * (1 - at), Math.PI * (1 - at) + 0.95] : [Math.PI * at, Math.PI * at + 0.95];
    ink.strokeStyle = `rgb(255 255 255 / ${strength * Math.sin(at * Math.PI)})`;
    ink.lineWidth = 1 + wide * 0.045;
    ink.beginPath();
    ink.ellipse(x, y, wide * 0.84, tall * 0.55, 0, from, to);
    ink.stroke();
  });
}

/** Nobody is as dizzy as it is itself. */
function drawFace(ink: Ink, { t, high }: Tornado, spot: Spot): void {
  const [x, y] = spot(high * FACE_AT);
  const wide = wideAt(high * FACE_AT);
  drawThingFace(ink, { x: x + Math.sin(t * 3.1) * wide * 0.16, y, size: wide * 0.4, mood: "dizzy", t });
}

/** Dust it throws out where it touches the floor. */
function drawFoot(ink: Ink, { t }: Tornado, spot: Spot): void {
  const [x, y] = spot(0);
  sticker(ink, ({ fill }) => {
    for (let i = 0; i < 9; i++) {
      const age = fraction(t * 1.1 + i * 0.618);
      const side = i % 2 ? 1 : -1;
      fill(i % 3 ? "#f1dfc0" : "#fff1d8", oval(x + side * (3 + age * (22 + (i % 4) * 5)), y - age * (6 + (i % 3) * 4) - 1, 4.4 * Math.sin(Math.PI * (0.25 + age * 0.75)) + 0.1));
    }
  });
}

/** The dark cloud it hangs from, with lightning in it. */
function drawCloud(ink: Ink, { t, high }: Tornado, spot: Spot): void {
  const [x, y] = spot(high);
  const wide = wideAt(high) * CLOUD.wide;
  const since = t % LIGHTNING_EVERY;
  const flash = since < LIGHTNING_FOR ? Math.abs(Math.sin((since / LIGHTNING_FOR) * Math.PI * 2)) : 0;
  const puffs = Array.from({ length: 9 }, (_, i): Puff => {
    const across = (i / 8 - 0.5) * 2;
    return [x + across * wide * 0.82 + Math.sin(t * 0.9 + i * 1.7) * 1.6, y - 3 - (1 - across ** 2) * 6 + Math.sin(i * 2.6) * 1.8, wide * (0.2 + (1 - Math.abs(across)) * 0.1)];
  });
  sticker(ink, (parts) => {
    drawPuffs(parts, puffs, "#7485cf", "#9fb0ee");
    parts.detail(() => {
      if (!flash) return;
      ink.globalCompositeOperation = "source-atop";
      glow(ink, x + Math.sin(Math.floor(t / LIGHTNING_EVERY) * 2.2) * wide * 0.5, y - 5, wide * 0.8, "255 246 190", flash);
    });
  });
  if (!flash) return;
  const bolt = x + Math.sin(Math.floor(t / LIGHTNING_EVERY) * 2.2) * wide * 0.5;
  ink.globalAlpha = flash;
  sticker(ink, ({ fill }) => fill("#ffe36b", shapeOf([bolt, y], [bolt - 4.4, y + 13], [bolt - 0.6, y + 12], [bolt - 3.4, y + 25], [bolt + 4.6, y + 9.5], [bolt + 1, y + 10], [bolt + 4, y])));
}
