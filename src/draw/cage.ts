/** Their cage, in cm: a circus one, with a striped roof. One half is behind the pets and the other in front of them. */
import { CAGE_DEEP, CAGE_TALL, type Cage, LOCK_SIZE, lockOf } from "../engine/cage";
import { clamp, mix } from "../engine/vectors";
import { type Camera, look } from "./camera";
import { type Parts, lines, oval, plate, shapeOf, sticker } from "./sticker";
import type { GlassBox, Layer } from "./surprise";

type Ink = CanvasRenderingContext2D;
type Point = readonly [x: number, y: number];

const BRASS = "#e3aa48";
const BRASS_BEHIND = "#a87a3a";
const SHINE = "rgb(255 243 205 / 0.75)";
const WOOD = "#9c6440";
const WOOD_DARK = "#7c4d31";
const STRIPES = ["#e8606b", "#fff4e2"] as const;
const ROPE = "#b08a5b";

/** From one bar to the next, about. */
const BARS_APART = 17;
const BAR = 1.7;
/** The ones behind end lower, or they would come out over the roof: we look down on it a little. */
const BACK_TALL = CAGE_TALL - 9;
/** How high the roof is over the bars, and how far it stands out. */
const ROOF = 17;
const EAVES = 6;
const RING = 5;
/** The height of the planks that the bars stand on. */
const PLANKS = 5;

/** Seconds in which the rope is pulled up again, and in which the dust settles. */
const ROPE_GOES = 0.7;
const DUST_LASTS = 0.8;

export function cageBox(cage: Cage, camera: Camera, top: number): GlassBox {
  const at = placeOn(cage, camera);
  const [left] = at(-cage.wide / 2 - EAVES - 16, 0, 0);
  const [right] = at(cage.wide / 2 + EAVES + 16, 0, 0);
  const [, bottom] = at(0, 0, CAGE_DEEP);
  const [, high] = hasRope(cage) ? look(camera, [cage.x, top, 0]) : at(0, CAGE_TALL + ROOF + RING * 3, -CAGE_DEEP);
  return { left, right, top: high, bottom: bottom + 8 };
}

const hasRope = ({ part, t }: Cage): boolean => part !== "shut" || t < ROPE_GOES;

/** A point of the cage, from the middle of its floor, on the glass. */
const placeOn = ({ x, y, sway }: Cage, camera: Camera) => (across: number, up: number, near: number): Point => {
  const [px, py] = look(camera, [x + across + sway.at * up, y + up, near]);
  return [px, py];
};
type Place = ReturnType<typeof placeOn>;

export function drawCage(ink: Ink, cage: Cage, camera: Camera, layer: Layer, top: number): void {
  const at = placeOn(cage, camera);
  if (layer === "behind") return drawBack(ink, cage, at);
  if (hasRope(cage)) drawRope(ink, cage, at, look(camera, [cage.x, top, 0])[1]);
  drawFront(ink, cage, at);
  drawLock(ink, cage, camera);
  if (cage.part === "shut" && cage.t < DUST_LASTS) drawDust(ink, cage, at);
}

/** Where the bars are, from the middle: the outer ones are its corners. */
function barsOf({ wide }: Cage): number[] {
  const count = Math.max(4, Math.round(wide / BARS_APART));
  return Array.from({ length: count + 1 }, (_, i) => mix(-wide / 2, wide / 2, i / count));
}

function drawBack(ink: Ink, cage: Cage, at: Place): void {
  const half = cage.wide / 2;
  sticker(ink, ({ fill, line }) => {
    fill(WOOD_DARK, shapeOf(at(-half, 0, -CAGE_DEEP), at(half, 0, -CAGE_DEEP), at(half, 0, CAGE_DEEP), at(-half, 0, CAGE_DEEP)));
    line(BRASS_BEHIND, BAR, (path) => barsOf(cage).forEach((x) => lines(at(x, 0, -CAGE_DEEP), at(x, BACK_TALL, -CAGE_DEEP))(path)));
  });
}

function drawFront(ink: Ink, cage: Cage, at: Place): void {
  const half = cage.wide / 2;
  const bars = barsOf(cage);
  sticker(ink, (parts) => {
    parts.line(BRASS, BAR, (path) => bars.forEach((x) => lines(at(x, 0, CAGE_DEEP), at(x, CAGE_TALL, CAGE_DEEP))(path)));
    parts.detail((only) => {
      only.lineWidth = 0.45;
      only.strokeStyle = SHINE;
      only.beginPath();
      for (const x of bars) lines(at(x - 0.4, PLANKS, CAGE_DEEP), at(x - 0.4, CAGE_TALL, CAGE_DEEP))(only);
      only.stroke();
    });
    const [left, floor] = at(-half - 2, 0, CAGE_DEEP);
    parts.fill(WOOD, plate(left, floor - PLANKS, cage.wide + 4, PLANKS + 1.5, 1.6));
    drawRoof(parts, half, at);
  });
}

/** Stripes from the edge up to the ring, each a little round at its lower end. */
function drawRoof({ fill, line }: Parts, half: number, at: Place): void {
  const [edge, ridge] = [half + EAVES, half * 0.62];
  const count = Math.max(7, Math.round(edge / 9)) | 1;
  const [, low] = at(0, CAGE_TALL, CAGE_DEEP);
  const [, high] = at(0, CAGE_TALL + ROOF, 0);
  const along = (half: number, i: number, up: number): number => at(mix(-half, half, i / count), up, 0)[0];
  for (let i = 0; i < count; i++) {
    const [a, b] = [along(edge, i, CAGE_TALL), along(edge, i + 1, CAGE_TALL)];
    const [c, d] = [along(ridge, i + 1, CAGE_TALL + ROOF), along(ridge, i, CAGE_TALL + ROOF)];
    fill(STRIPES[i % 2]!, (path) => {
      path.moveTo(a, low);
      path.quadraticCurveTo((a + b) / 2, low + 6.5, b, low);
      path.lineTo(c, high);
      path.lineTo(d, high);
      path.closePath();
    });
  }
  const [x, y] = at(0, CAGE_TALL + ROOF, 0);
  line(BRASS, 1.8, oval(x, y - RING, RING));
  line(BRASS, 2.6, lines([along(ridge, 0, CAGE_TALL + ROOF), high], [along(ridge, count, CAGE_TALL + ROOF), high]));
}

/** From the top of the screen to the ring. Once the cage stands there it is pulled up. */
function drawRope(ink: Ink, { part, t }: Cage, at: Place, top: number): void {
  const [x, y] = at(0, CAGE_TALL + ROOF + RING * 2, 0);
  // It comes down for the ring first when the cage goes, and leaves by itself when it stays.
  const gone = part === "shut" ? t / ROPE_GOES : part === "goes" ? clamp(1 - t / 0.4, 0, 1) : 0;
  const end = mix(y, top, gone);
  sticker(ink, ({ line, detail }) => {
    line(ROPE, 1.8, lines([x, top], [x, end]));
    detail((only) => {
      only.strokeStyle = "rgb(90 60 30 / 0.5)";
      only.lineWidth = 0.5;
      only.beginPath();
      for (let turn = end; turn > top; turn -= 4) lines([x - 0.8, turn], [x + 0.8, turn - 2])(only);
      only.stroke();
    });
  });
}

/** Large, golden, and with a keyhole that wants to be clicked. */
function drawLock(ink: Ink, cage: Cage, camera: Camera): void {
  const [lx, ly, lz] = lockOf(cage);
  const [x, y] = look(camera, [lx + cage.sway.at * 48, ly, lz]);
  const isOpen = 1 - clamp(cage.lock.at, 0, 1);
  ink.save();
  ink.translate(x, y);
  // It hangs on its bow, and swings when the cage does.
  ink.rotate(cage.sway.at * -4);
  sticker(ink, ({ fill, line, detail }) => {
    line("#cfd3da", 2, (path) => {
      const lift = isOpen * 3.4;
      path.moveTo(3.4, -1);
      path.lineTo(3.4, -5 - lift);
      path.arc(0, -5 - lift, 3.4, 0, Math.PI, true);
      path.lineTo(-3.4, -1 - isOpen * 4.4);
    });
    fill("#f0b93f", plate(-LOCK_SIZE + 1, -2, (LOCK_SIZE - 1) * 2, 10.5, 2.6));
    detail((only) => {
      only.fillStyle = "rgb(255 246 214 / 0.65)";
      only.beginPath();
      plate(-LOCK_SIZE + 2.2, -0.9, 1.5, 8, 0.8)(only);
      only.fill();
      only.fillStyle = "#5b3b18";
      only.beginPath();
      oval(0, 2.2, 1.6)(only);
      plate(-0.7, 2.6, 1.4, 3.8, 0.5)(only);
      only.fill();
    });
  });
  ink.restore();
}

/** Where it hit the floor, on both sides. */
function drawDust(ink: Ink, { wide, t }: Cage, at: Place): void {
  const part = t / DUST_LASTS;
  ink.fillStyle = "#b9a88f";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const [x, y] = at(side * (wide / 2 - 6 + part * (8 + i * 5)), 2 + i * 1.6 * part, CAGE_DEEP);
      ink.globalAlpha = 0.5 * (1 - part);
      ink.beginPath();
      oval(x, y, 2.5 + part * (5 - i * 0.7))(ink);
      ink.fill();
    }
  }
  ink.globalAlpha = 1;
}
