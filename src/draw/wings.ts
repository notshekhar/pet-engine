/** Thin wings that let the light through: folded along the back, or open. Not fur, so they are drawn around the painted pet and not with it. */
import { type Coat, bodyOf } from "../engine/animals";
import { bodyWays } from "../engine/frame";
import type { Pet } from "../engine/pet";
import { CHEST, MIDDLE, STEP } from "../engine/skeleton";
import { type Vec, add, clamp, mix } from "../engine/vectors";
import { type Camera, look } from "./camera";
import { OUTLINE_INK } from "./painter";

/** Where the parts of a wing are from the shoulder, `[ahead, up, out]`, as parts of how long it is: on the back, and open. */
const PARTS = {
  wrist: { folded: [-0.02, 0.17, 0.13], open: [0.1, 0.42, 0.42] },
  tip: { folded: [-0.78, 0.24, 0.12], open: [-0.42, 0.52, 1] },
  middle: { folded: [-0.68, 0.04, 0.2], open: [-0.62, 0.08, 0.6] },
  root: { folded: [-0.42, 0, 0.08], open: [-0.55, -0.02, 0.1] },
} as const satisfies Record<string, { readonly folded: Vec; readonly open: Vec }>;
type Part = keyof typeof PARTS;
type Point = readonly [x: number, y: number];
type Wing = Readonly<Record<Part | "shoulder", Point>>;

/** Sailing, they give a little with the air: so far up and down at the tips, and so often. */
const GIVES = { far: 0.09, often: 11 } as const;

/** How clear they are. */
const CLEAR = { membrane: 0.62, edge: 0.8 } as const;
const RIB = 0.34;
const EDGE = 1.5;

/** One of them on the glass, and how near to us it is. */
function wingOf(pet: Pet, long: number, way: 1 | -1, camera: Camera): { readonly wing: Wing; readonly near: number } {
  const { ahead, up, side } = bodyWays(pet);
  const open = clamp(pet.wings.at, 0, 1.15);
  const gives = pet.inAir || pet.loose ? Math.sin(pet.step * STEP * GIVES.often) * GIVES.far * open : 0;
  const { girth } = bodyOf(pet);
  const from = ([out, high, across]: Vec, middle: Vec): Vec => add(add(add(middle, ahead, out), up, high), side, across * way);
  const shoulder = from([-1, 3.4 * girth, 1.3 * girth], pet.joints[CHEST]!);
  const place = (part: Part): Vec => {
    const { folded, open: spread } = PARTS[part];
    const [out, high, across] = folded.map((at, i) => mix(at, spread[i]!, open) * long) as Vec;
    return from([out, high + gives * across, across], shoulder);
  };
  const seen = (point: Vec): Point => {
    const [x, y] = look(camera, point);
    return [x, y];
  };
  const middle = place("middle");
  return {
    wing: { shoulder: seen(shoulder), wrist: seen(place("wrist")), tip: seen(place("tip")), middle: seen(middle), root: seen(place("root")) },
    near: look(camera, middle)[2] - look(camera, pet.joints[MIDDLE]!)[2],
  };
}

/** Pulled in between its fingers, as skin is that is stretched. */
const between = ([ax, ay]: Point, [bx, by]: Point, [tx, ty]: Point, pulled: number): Point => [mix((ax + bx) / 2, tx, pulled), mix((ay + by) / 2, ty, pulled)];

function outline(ink: CanvasRenderingContext2D, { shoulder, wrist, tip, middle, root }: Wing): void {
  ink.beginPath();
  ink.moveTo(...shoulder);
  ink.lineTo(...wrist);
  ink.quadraticCurveTo(...between(wrist, tip, middle, -0.18), ...tip);
  ink.quadraticCurveTo(...between(tip, middle, wrist, 0.3), ...middle);
  ink.quadraticCurveTo(...between(middle, root, wrist, 0.25), ...root);
  ink.closePath();
}

function drawWing(ink: CanvasRenderingContext2D, wing: Wing, [shoulderInk, tipInk]: NonNullable<Coat["wings"]>, ribInk: string): void {
  ink.save();
  ink.lineCap = ink.lineJoin = "round";
  outline(ink, wing);
  ink.globalAlpha = CLEAR.edge;
  ink.strokeStyle = OUTLINE_INK;
  ink.lineWidth = EDGE;
  ink.stroke();
  const light = ink.createLinearGradient(...wing.shoulder, ...wing.tip);
  light.addColorStop(0, shoulderInk);
  light.addColorStop(1, tipInk);
  ink.globalAlpha = CLEAR.membrane;
  ink.fillStyle = light;
  ink.fill();
  ink.globalAlpha = CLEAR.edge;
  ink.strokeStyle = ribInk;
  ink.lineWidth = RIB * 1.7;
  ink.beginPath();
  ink.moveTo(...wing.shoulder);
  ink.lineTo(...wing.wrist);
  ink.quadraticCurveTo(...between(wing.wrist, wing.tip, wing.middle, -0.18), ...wing.tip);
  ink.stroke();
  ink.lineWidth = RIB;
  ink.beginPath();
  for (const end of [wing.middle, wing.root]) {
    ink.moveTo(...wing.wrist);
    ink.lineTo(...end);
  }
  ink.stroke();
  ink.restore();
}

/** The one behind it, then `draw`, and then the one on our side. */
export function withWings(ink: CanvasRenderingContext2D, pet: Pet, coat: Coat, camera: Camera, draw: () => void): void {
  const { wings } = bodyOf(pet);
  if (!wings || !coat.wings) return draw();
  const both = ([1, -1] as const).map((way) => wingOf(pet, wings.long, way, camera)).sort((one, other) => one.near - other.near);
  for (const { wing, near } of both) if (near <= 0) drawWing(ink, wing, coat.wings, coat.dark);
  draw();
  for (const { wing, near } of both) if (near > 0) drawWing(ink, wing, coat.wings, coat.dark);
}
