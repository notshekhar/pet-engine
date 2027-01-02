import type { Dot } from "../../engine/surprises/dot";
import { type Camera, look } from "../camera";
import { disc } from "../trace";
import type { GlassBox } from ".";

const GLOW = 9;
/** Its middle is this far over the floor, in cm. */
const OVER_FLOOR = 2.4;

export function dotBox({ x, y }: Dot, camera: Camera): GlassBox {
  const [px, py] = look(camera, [x, y + OVER_FLOOR, 0]);
  return { left: px - GLOW, right: px + GLOW, top: py - GLOW, bottom: py + GLOW };
}

export function drawDot(ink: CanvasRenderingContext2D, { x, y }: Dot, camera: Camera): void {
  const [px, py] = look(camera, [x, y + OVER_FLOOR, 0]);
  const glow = ink.createRadialGradient(px, py, 0, px, py, GLOW);
  glow.addColorStop(0, "rgb(255 40 40 / 0.75)");
  glow.addColorStop(1, "rgb(255 40 40 / 0)");
  ink.fillStyle = glow;
  ink.fillRect(px - GLOW, py - GLOW, GLOW * 2, GLOW * 2);
  ink.fillStyle = "#ff2d2d";
  disc(ink, px, py, 2.9, 2.3);
  ink.fillStyle = "#ffd9d4";
  disc(ink, px, py, 1.3, 0.95);
}
