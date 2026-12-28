/** What hangs from a face and feels its way: soft, never quite still, and stretched out to whoever it wants to know. */
import { type Coat, bodyOf } from "../engine/animals";
import { headFrame, noseEnd } from "../engine/headFrame";
import type { Pet } from "../engine/pet";
import { STEP } from "../engine/skeleton";
import { type Vec, add, clamp, mix, scaled } from "../engine/vectors";
import { type Camera, facingUs, look } from "./camera";
import { OUTLINE_INK } from "./painter";

/** Where each grows, across the face, and how long it is, as a part of the longest. */
const GROW = [[-1, 0.75], [-0.55, 1], [-0.15, 0.6], [0.2, 0.85], [0.6, 1], [1, 0.7]] as const;
const WIDE = 0.62;
/** The darker line round each, so that they show on a face of the same red. */
const SHADE = 0.42;
const OUTLINE = 1.3;
/** So far each swings by itself, and how much it trails behind a head that moves, for every cm a second. */
const SWINGS = 0.13;
const TRAILS = 0.004;

type Ink = CanvasRenderingContext2D;

/** When its head is down they lie on the floor, and the rest of them goes on along it. */
function onFloor(pet: Pet, [x, y, z]: Vec): Vec {
  const under = pet.floor + WIDE / 2 - y;
  return under <= 0 ? [x, y, z] : [x + Math.cos(pet.yaw) * under * 0.6, y + under, z + under * 0.6];
}

/** Its mouth is what it feels with: open, all of them reach out to the front. */
function path(ink: Ink, pet: Pet, long: number, camera: Camera): void {
  const { up, side, ahead } = headFrame(pet);
  const { at, thick } = noseEnd(pet);
  const reaches = clamp(pet.mouth.at, 0, 1);
  const t = pet.step * STEP;
  const trails = clamp(-pet.vx * TRAILS, -0.5, 0.5);
  ink.beginPath();
  GROW.forEach(([across, part], i) => {
    const root = add(add(add(at, side, across * thick * 1.25), up, -thick * 0.55), ahead, -Math.abs(across) * 0.8);
    const reach = part * long;
    const swing = Math.sin(t * 1.7 + i * 1.3) * SWINGS;
    // Hanging they go straight down, wherever the head points.
    const way: Vec = [mix(trails + swing, ahead[0] * 0.95, reaches), mix(-1, -0.12 + swing, reaches), mix(0.1, ahead[2] * 0.95, reaches)];
    const bend = add(add(root, way, reach * 0.55), scaled(side, across), 0.7);
    const tip = add(add(root, way, reach), scaled(ahead, 0.6 + swing * 2));
    const [[x, y], [bx, by], [ex, ey]] = [look(camera, root), look(camera, onFloor(pet, bend)), look(camera, onFloor(pet, tip))];
    ink.moveTo(x, y);
    ink.quadraticCurveTo(bx, by, ex, ey);
  });
}

function strokeWith(ink: Ink, strokes: readonly (readonly [color: string, wide: number])[]): void {
  ink.save();
  ink.lineCap = "round";
  for (const [color, wide] of strokes) {
    ink.strokeStyle = color;
    ink.lineWidth = wide;
    ink.stroke();
  }
  ink.restore();
}

/** Their light edge, then `draw`, and then they: so the edge goes round all of it, and never across its face. */
export function withTendrils(ink: Ink, pet: Pet, coat: Coat, camera: Camera, draw: () => void): void {
  const { tendrils } = bodyOf(pet);
  if (!tendrils || !coat.tendrils) return draw();
  path(ink, pet, tendrils, camera);
  strokeWith(ink, [[OUTLINE_INK, WIDE + SHADE + OUTLINE]]);
  draw();
  if (facingUs(camera, headFrame(pet).ahead) < -0.35) return;
  path(ink, pet, tendrils, camera);
  strokeWith(ink, [[coat.lid, WIDE + SHADE], [coat.tendrils, WIDE]]);
}
