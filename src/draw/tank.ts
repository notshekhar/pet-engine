/** A glass box on somebody's back: its far sides, what floats in it, its near sides, and the lamp of what carries it. */
import { type Coat, bodyOf } from "../engine/animals";
import { bodyWays } from "../engine/frame";
import type { Pet } from "../engine/pet";
import { CHEST, HEAD, HIP } from "../engine/skeleton";
import { type Vec, add, between, scaled } from "../engine/vectors";
import { type Camera, facingUs, look } from "./camera";
import { OUTLINE_INK } from "./painter";
import { disc } from "./trace";

type Ink = CanvasRenderingContext2D;
type Point = readonly [x: number, y: number];
interface Side {
  readonly corners: readonly Point[];
  /** How much it faces us: less than 0 is a far one. */
  readonly near: number;
}

const GLASS = { far: "rgb(120 205 190 / 0.34)", near: "rgb(190 240 230 / 0.2)", edge: { far: "#54797a", near: "rgb(84 121 122 / 0.6)" }, shine: "rgb(255 255 255 / 0.5)" } as const;
const EDGE = 0.42;
const OUTLINE = 1.9;
/** The box is this much lower than the middle of what floats in it, as a part of how high it is. */
const FLOATS = 0.06;

/** The six sides of it. It stands on the back, however the one inside turns. */
function sidesOf(pet: Pet, camera: Camera): Side[] {
  const { wide, high } = bodyOf(pet).tank!;
  const { ahead, up, side } = bodyWays(pet);
  // It floats a little behind when it is carried off quickly.
  const middle = pet.loose ? pet.joints[HEAD]! : between(pet.joints[HEAD]!, add(between(pet.joints[HIP]!, pet.joints[CHEST]!, 0.5), up, bodyOf(pet).tank!.over), 0.6);
  const ways: readonly Vec[] = [scaled(ahead, wide), scaled(up, high), scaled(side, wide)];
  const centre = add(middle, up, -high * FLOATS);
  return ways.flatMap((way, i) => [1, -1].map((sign): Side => {
    const [one, other] = [ways[(i + 1) % 3]!, ways[(i + 2) % 3]!];
    const face = add(centre, way, sign);
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]): Point => {
      const [x, y] = look(camera, add(add(face, one, a!), other, b!));
      return [x, y];
    });
    return { corners, near: facingUs(camera, scaled(way, sign)) };
  }));
}

function path(ink: Ink, sides: readonly Side[]): void {
  ink.beginPath();
  for (const { corners } of sides) {
    corners.forEach((corner, i) => (i ? ink.lineTo(...corner) : ink.moveTo(...corner)));
    ink.closePath();
  }
}

function drawSides(ink: Ink, sides: readonly Side[], where: "far" | "near"): void {
  for (const side of sides) {
    path(ink, [side]);
    ink.fillStyle = GLASS[where];
    ink.fill();
    ink.strokeStyle = GLASS.edge[where];
    ink.lineWidth = EDGE;
    ink.stroke();
  }
}

/** Light on the pane that faces us most, from one corner across. */
function drawShine(ink: Ink, sides: readonly Side[]): void {
  const { corners } = sides.reduce((best, side) => (side.near > best.near ? side : best));
  const [a, b, , d] = corners as readonly [Point, Point, Point, Point];
  const at = (across: number, down: number): Point => [a[0] + (b[0] - a[0]) * across + (d[0] - a[0]) * down, a[1] + (b[1] - a[1]) * across + (d[1] - a[1]) * down];
  ink.strokeStyle = GLASS.shine;
  ink.lineWidth = 0.9;
  ink.beginPath();
  for (const far of [0.24, 0.36]) {
    ink.moveTo(...at(0.12, far));
    ink.lineTo(...at(far, 0.12));
  }
  ink.stroke();
}

/** How wide its beam gets, in radians to each side, and how far it goes, in cm. */
const BEAM = { wide: 0.34, far: 34 } as const;
const LAMP = 1.1;

/** Green, on the front of what carries it. It scans with it when others would open their mouth. */
function drawLamp(ink: Ink, pet: Pet, color: string, camera: Camera): void {
  const { ahead, up } = bodyWays(pet);
  const { girth } = bodyOf(pet);
  const [x, y] = look(camera, add(add(pet.joints[CHEST]!, ahead, 3.9 * girth), up, 0.4));
  const scans = Math.min(1, pet.mouth.at);
  if (scans > 0.05) {
    const [hx, hy] = look(camera, add(pet.joints[CHEST]!, ahead, 40));
    // Up and down the one in front of it, as its head does.
    const way = Math.atan2(hy - y, hx - x) - pet.head.pitch.at;
    const light = ink.createRadialGradient(x, y, 0, x, y, BEAM.far);
    light.addColorStop(0, `rgb(${color} / ${0.6 * scans})`);
    light.addColorStop(1, `rgb(${color} / 0)`);
    ink.fillStyle = light;
    ink.beginPath();
    ink.moveTo(x, y);
    ink.arc(x, y, BEAM.far, way - BEAM.wide, way + BEAM.wide);
    ink.closePath();
    ink.fill();
  }
  const glows = ink.createRadialGradient(x, y, 0, x, y, LAMP * 3);
  glows.addColorStop(0, `rgb(${color} / 0.75)`);
  glows.addColorStop(1, `rgb(${color} / 0)`);
  ink.fillStyle = glows;
  disc(ink, x, y, LAMP * 3);
  if (facingUs(camera, ahead) < -0.4) return;
  ink.fillStyle = "#e9fff4";
  disc(ink, x, y, LAMP * 0.55, LAMP);
}

/** Its far sides, then `draw`, and then its near ones. */
export function withTank(ink: Ink, pet: Pet, coat: Coat, camera: Camera, draw: () => void): void {
  if (!bodyOf(pet).tank) return draw();
  const sides = sidesOf(pet, camera);
  const [far, near] = [sides.filter((side) => side.near <= 0), sides.filter((side) => side.near > 0)];
  ink.save();
  ink.lineJoin = ink.lineCap = "round";
  path(ink, sides);
  ink.strokeStyle = OUTLINE_INK;
  ink.lineWidth = EDGE + OUTLINE;
  ink.stroke();
  // Pale behind the glass, or the light edge would show through it on a dark page. One by one: together they cancel each other out.
  ink.fillStyle = OUTLINE_INK;
  for (const side of sides) {
    path(ink, [side]);
    ink.fill();
  }
  drawSides(ink, far, "far");
  draw();
  drawSides(ink, near, "near");
  drawShine(ink, near);
  if (coat.lamp) drawLamp(ink, pet, coat.lamp, camera);
  ink.restore();
}
