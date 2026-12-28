import { type Coat, animalOf, bodyOf } from "../engine/animals";
import { headFrame, noseEnd } from "../engine/headFrame";
import type { Pet } from "../engine/pet";
import { HEAD } from "../engine/skeleton";
import { add, dot, unit } from "../engine/vectors";
import { type Camera, facingUs, look } from "./camera";
import { drawEye } from "./eyes";
import { OUTLINE_INK } from "./painter";
import { isUnderShell } from "./shell";
import { type Place, disc, round, trace } from "./trace";

/** Where on the face: `right` and `down` say which way from the middle of the skull, `out` how far apart a pair is. */
interface FaceSpot {
  readonly right: number;
  readonly down: number;
  readonly out?: number;
}

/** A flat spot on the skull, seen from where we are. Nothing is drawn on one that is turned away. */
function onFace(pet: Pet, camera: Camera, { right, down, out = 0 }: FaceSpot, draw: (place: Place) => void): void {
  const { up, side, ahead } = headFrame(pet);
  const way = unit(add(add(ahead, side, right), up, -down));
  const [across, high] = [unit(add(side, way, -dot(side, way))), unit(add(up, way, -dot(up, way)))];
  if (facingUs(camera, way) < 0.1) return;
  const middle = add(add(pet.joints[HEAD]!, side, Math.sign(right) * out), way, bodyOf(pet).skull + 0.1);
  draw((x, y) => look(camera, add(add(middle, across, x), high, y)));
}

export function drawFace(ink: CanvasRenderingContext2D, pet: Pet, camera: Camera): void {
  const { eye, snout, skull, disc, tank } = bodyOf(pet);
  if (disc || isUnderShell(pet, camera)) return;
  const { coat } = animalOf(pet.kind);
  ink.lineCap = ink.lineJoin = "round";
  for (const way of [-1, 1]) onFace(pet, camera, { right: eye.apart * way, down: eye.down, out: 1.1 }, (place) => drawEye(ink, pet, coat, place));
  if (tank) return;
  if (snout.forked) drawTongue(ink, pet, snout.forked, camera);
  if (coat.whiskers) drawWhiskers(ink, pet, coat.whiskers, camera);
  if (coat.nostrils) return drawNostrils(ink, pet, coat.nostrils, camera);
  if (snout.to[0] + snout.narrow > skull + 0.8) return drawMuzzle(ink, pet, coat, camera);
  onFace(pet, camera, { right: 0, down: 0.42 }, (place) => drawNose(ink, coat, place));
  onFace(pet, camera, { right: 0, down: 0.66 }, (place) => drawMouth(ink, pet, place));
}

function drawNose(ink: CanvasRenderingContext2D, coat: Coat, place: Place): void {
  ink.fillStyle = coat.nose;
  trace(ink, place, [[-0.8, 0.35], [0, 0.45], [0.8, 0.35], [0.15, -0.5], [-0.15, -0.5]]);
  ink.fill();
}

function drawMouth(ink: CanvasRenderingContext2D, { mouth }: Pet, place: Place): void {
  if (mouth.at < 0.05) return;
  ink.fillStyle = "#c8374a";
  ink.strokeStyle = "#1a0d0f";
  ink.lineWidth = 0.25;
  trace(ink, place, round(1.25, 1.7 * mouth.at));
  ink.fill();
  ink.stroke();
}

/** A long snout carries its nose on the tip, and under it the tongue. */
function drawMuzzle(ink: CanvasRenderingContext2D, pet: Pet, coat: Coat, camera: Camera): void {
  const { up, ahead } = headFrame(pet);
  const { snout } = bodyOf(pet);
  if (facingUs(camera, ahead) < -0.25) return;
  const tip = add(add(pet.joints[HEAD]!, ahead, snout.to[0] + snout.narrow * 0.72), up, snout.to[1] + snout.narrow * 0.5);
  const open = pet.mouth.at;
  if (open > 0.05) {
    const [x, y] = look(camera, add(add(tip, up, -snout.narrow * 1.15), ahead, -0.9));
    ink.fillStyle = "#ef7d8e";
    disc(ink, x, y + open * 0.9, 0.85, 0.5 + open * 1.5);
  }
  const [x, y] = look(camera, tip);
  ink.fillStyle = coat.nose;
  disc(ink, x, y, 1.15, 0.9);
  ink.fillStyle = "rgb(255 255 255 / 0.55)";
  disc(ink, x - 0.3, y - 0.35, 0.3, 0.2);
}

const TONGUE_INK = "#a81f33";
/** It bends down a little on its way out, and its two tips stand so far apart, as parts of its length. */
const TONGUE = { bends: 0.12, splits: 0.62, apart: 0.24 } as const;

/** Thin, with two tips, and only there for a moment. */
function drawTongue(ink: CanvasRenderingContext2D, pet: Pet, long: number, camera: Camera): void {
  const open = Math.min(1, pet.mouth.at);
  if (open < 0.05) return;
  const { up, side, ahead } = headFrame(pet);
  const { at, thick } = noseEnd(pet);
  const root = add(add(at, ahead, thick * 0.6), up, -thick * 0.45);
  const spot = (part: number, high: number, across: number): [number, number] => {
    const [x, y] = look(camera, add(add(add(root, ahead, part * long * open), up, (high - TONGUE.bends * part) * long * open), side, across * long * open));
    return [x, y];
  };
  const fork = spot(TONGUE.splits, 0, 0);
  ink.beginPath();
  for (const way of [-1, 1]) {
    ink.moveTo(...spot(0, 0, 0));
    ink.lineTo(...fork);
    ink.lineTo(...spot(1, way * TONGUE.apart * 0.6, way * TONGUE.apart));
  }
  for (const [color, wide] of [[OUTLINE_INK, 1.5], [TONGUE_INK, 0.6]] as const) {
    ink.strokeStyle = color;
    ink.lineWidth = wide;
    ink.stroke();
  }
}

/** Where they grow on the end of its nose, and which way each of them hangs, `[ahead, out]`. */
const WHISKERS = [[-0.7, 0.9], [0.1, 0.5], [0.9, 0.2], [0.1, -0.5], [-0.7, -0.9]] as const;

function drawWhiskers(ink: CanvasRenderingContext2D, pet: Pet, color: string, camera: Camera): void {
  const { up, side, ahead } = headFrame(pet);
  const { at, thick } = noseEnd(pet);
  ink.strokeStyle = color;
  ink.lineWidth = 0.32;
  ink.beginPath();
  for (const [forward, out] of WHISKERS) {
    const root = add(add(add(at, up, -thick * 0.98), side, out * thick * 0.5), ahead, forward * 0.4 + thick * 0.2);
    const bend = add(add(add(root, up, -1.1), side, out * 0.7), ahead, forward * 0.5);
    const [[x, y], [bx, by], [ex, ey]] = [look(camera, root), look(camera, bend), look(camera, add(add(bend, up, -2), ahead, forward * -0.3))];
    ink.moveTo(x, y);
    ink.quadraticCurveTo(bx, by, ex, ey);
  }
  ink.stroke();
}

/** Two of them on the end of a large soft snout, and under it the tongue. */
function drawNostrils(ink: CanvasRenderingContext2D, pet: Pet, color: string, camera: Camera): void {
  const { up, side, ahead } = headFrame(pet);
  if (facingUs(camera, ahead) < -0.1) return;
  const { at, thick: wide } = noseEnd(pet);
  const end = add(at, ahead, wide * 0.8);
  const open = pet.mouth.at;
  const { snout, tendrils } = bodyOf(pet);
  // A trunk is no mouth, and neither are tendrils.
  if (open > 0.05 && !snout.trunk && !snout.forked && !tendrils) {
    const [x, y] = look(camera, add(add(end, up, -wide * 0.85), ahead, -0.6));
    ink.fillStyle = "#ef7d8e";
    disc(ink, x, y + open * 0.8, 1, 0.4 + open * 1.5);
  }
  ink.fillStyle = color;
  for (const way of [-1, 1]) {
    const [x, y] = look(camera, add(add(end, side, way * wide * 0.42), up, wide * 0.22));
    disc(ink, x, y, 0.36, 0.5);
  }
}
