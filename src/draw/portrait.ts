/** A small picture of an animal's face, for choosing one. */
import type { PetKind } from "../engine/animals";
import { newPet } from "../engine/newPet";
import { measureIn } from "../engine/ownUnits";
import { HEAD } from "../engine/skeleton";
import { UP, add } from "../engine/vectors";
import { SIDE_TILT, cameraAt, inWorld, look } from "./camera";
import { withExtras } from "./extras";
import { drawFace } from "./face";
import type { PetPainter } from "./painter";
import { pictureOf } from "./picture";

/** This much of the animal is in the picture, in cm. */
const WIDE = 27;

/** Fills a square canvas that is `size` CSS pixels wide. */
export function drawPortrait(canvas: HTMLCanvasElement, kind: PetKind, painter: PetPainter, size: number): void {
  const pet = newPet({ kind, x: 0, floor: 0, seed: 1, yaw: 0.95, wool: { x: 0 } });
  // In the pictures all of them are as large.
  measureIn(pet, 1);
  const camera = cameraAt(0, 0, SIDE_TILT);
  const [x, y] = look(camera, add(pet.joints[HEAD]!, UP, 2));
  const pixels = Math.round(size * devicePixelRatio);
  canvas.width = canvas.height = pixels;
  const picture = pictureOf(pet, camera, { middle: [x, y], wide: WIDE, pixels, outline: 1 });
  painter.paint([picture]);
  const ink = canvas.getContext("2d");
  if (!ink) return;
  const scale = pixels / WIDE;
  inWorld(ink, { left: pixels / 2 - x * scale, floor: pixels / 2 - y * scale, scale, camera }, { x: 0, y: 0 }, () => withExtras(ink, pet, camera, () => {
    painter.stamp(ink, picture, x - WIDE / 2, y - WIDE / 2, WIDE);
    drawFace(ink, pet, camera);
  }));
}
