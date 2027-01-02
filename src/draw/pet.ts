/** A pet and what it has with it, on a square canvas that goes where it goes and is as large as that needs. */
import type { Pet } from "../engine/pet";
import { HEAD, MIDDLE } from "../engine/skeleton";
import { between, clamp } from "../engine/vectors";
import { drawStars } from "./around";
import { drawBones } from "./bones";
import { withBox } from "./box";
import { drawBubbles } from "./bubbles";
import { drawButterfly } from "./butterfly";
import { type Camera, type View, inWorld, look } from "./camera";
import { withExtras } from "./extras";
import { drawFace } from "./face";
import { withProp } from "./pastimes";
import { type Picture, pictureOf } from "./picture";
import { reachFrom } from "./reach";

/** In cm: wide enough for nearly all that a pet does, so its canvas seldom has to be another one. */
const PET_SHEET = 100;
/** It grows by this much at a time, in cm, when something would not fit: what goes over its edge is cut off in a straight line. */
const GROWS_BY = 20;
/** And never more than this: what is farther away is a thing it has just left behind. */
const WIDEST = 200;

const middleOf = (pet: Pet, camera: Camera): readonly [number, number] => {
  const [x, y] = look(camera, between(pet.joints[MIDDLE]!, pet.joints[HEAD]!, 0.4));
  return [x, y];
};

/** The square a pet is drawn on, in cm on the glass. */
interface PetSquare {
  readonly middle: readonly [number, number];
  readonly wide: number;
}

function squareOf(pet: Pet, camera: Camera): PetSquare {
  const middle = middleOf(pet, camera);
  const needs = Math.ceil((reachFrom(middle, pet, camera) * 2) / GROWS_BY) * GROWS_BY;
  return { middle, wide: clamp(needs, PET_SHEET, WIDEST) };
}

/** Where on the page its canvas belongs, and how wide that is, in points. */
export function petSheet(pet: Pet, { left, floor, scale, camera }: View): { readonly x: number; readonly y: number; readonly size: number } {
  const { middle: [x, y], wide } = squareOf(pet, camera);
  return { x: left + (x - camera.x - wide / 2) * scale, y: floor + (y - wide / 2) * scale, size: wide * scale };
}

/** The line round it is as wide round an elephant as it is round a rat, in cm of the room. */
const OUTLINE = 1;

/** Puts something painted on a square `wide` in the ink's own units. */
export type Stamp = (ink: CanvasRenderingContext2D, left: number, top: number, wide: number) => void;

/** The pet itself, for the painter. `density`: pixels to a point of the page. */
export function petPicture(pet: Pet, { camera, scale }: View, density: number): Picture {
  const { middle, wide } = squareOf(pet, camera);
  return pictureOf(pet, camera, { middle, wide, pixels: Math.ceil(wide * scale * density), outline: OUTLINE / pet.size });
}

/** `stamp`: puts the painted pet there. */
export function drawPet(ink: CanvasRenderingContext2D, pet: Pet, view: View, stamp: Stamp, showsSkeleton: boolean): void {
  const { camera } = view;
  const { middle: [x, y], wide } = squareOf(pet, camera);
  inWorld(ink, view, petSheet(pet, view), () => {
    withProp(ink, pet, camera, () => withBox(ink, pet, camera, () => {
      withExtras(ink, pet, camera, () => {
        stamp(ink, x - wide / 2, y - wide / 2, wide);
        drawFace(ink, pet, camera);
      });
      if (showsSkeleton) drawBones(ink, pet, camera);
    }));
    drawBubbles(ink, pet, camera);
    drawButterfly(ink, pet, camera);
    drawStars(ink, pet, camera);
  });
}
