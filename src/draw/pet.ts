/** All of a pet, on square canvases that go where it goes: what is under it, the pet, and what is said over everybody's head. */
import type { Pet } from "../engine/pet";
import { HEAD, MIDDLE } from "../engine/skeleton";
import { between } from "../engine/vectors";
import { drawPetShadow, drawPuffs, drawStars } from "./around";
import { drawBones } from "./bones";
import { withBox } from "./box";
import { drawBubbles } from "./bubbles";
import { drawButterfly } from "./butterfly";
import { type View, inWorld, look } from "./camera";
import { withExtras } from "./extras";
import { drawFace } from "./face";
import { withProp } from "./pastimes";
import { type Picture, pictureOf } from "./picture";

/** Wide enough, in cm, for a pet stretched out in any direction and for what it says. */
const PET_SHEET = 100;
/** And in points of the page. */
export const sheetSize = ({ scale }: View): number => PET_SHEET * scale;

/** The line round it is as wide round an elephant as it is round a rat, in cm of the room. */
const OUTLINE = 1;

/** Puts something painted on a square `wide` in the ink's own units. */
export type Stamp = (ink: CanvasRenderingContext2D, left: number, top: number, wide: number) => void;

/** Where on the page its canvas belongs, in pixels. */
export function petCorner(pet: Pet, { left, floor, scale, camera }: View): { x: number; y: number } {
  const [x, y] = middleOf(pet, camera);
  return { x: left + (x - camera.x - PET_SHEET / 2) * scale, y: floor + (y - PET_SHEET / 2) * scale };
}

const middleOf = (pet: Pet, camera: View["camera"]): readonly [number, number] => {
  const [x, y] = look(camera, between(pet.joints[MIDDLE]!, pet.joints[HEAD]!, 0.4));
  return [x, y];
};

/** A shadow falls on the floor, and never on somebody who stands there. */
export const drawUnder = (ink: CanvasRenderingContext2D, pet: Pet, view: View): void => inWorld(ink, view, petCorner(pet, view), () => drawPetShadow(ink, pet, view.camera));

/** Words are read, whoever stands in front of the one that says them. */
export const drawWords = (ink: CanvasRenderingContext2D, pet: Pet, view: View): void => inWorld(ink, view, petCorner(pet, view), () => drawPuffs(ink, pet, view));

/** The pet itself, for the painter: `pixels` is how wide its canvas is. */
export function petPicture(pet: Pet, { camera }: View, pixels: number): Picture {
  return pictureOf(pet, camera, { middle: middleOf(pet, camera), wide: PET_SHEET, pixels, outline: OUTLINE / pet.size });
}

/** `stamp`: puts the painted pet there. */
export function drawPet(ink: CanvasRenderingContext2D, pet: Pet, view: View, stamp: Stamp, showsSkeleton: boolean): void {
  const { camera } = view;
  const [x, y] = middleOf(pet, camera);
  inWorld(ink, view, petCorner(pet, view), () => {
    withProp(ink, pet, camera, () => withBox(ink, pet, camera, () => {
      withExtras(ink, pet, camera, () => {
        stamp(ink, x - PET_SHEET / 2, y - PET_SHEET / 2, PET_SHEET);
        drawFace(ink, pet, camera);
      });
      if (showsSkeleton) drawBones(ink, pet, camera);
    }));
    drawBubbles(ink, pet, camera);
    drawButterfly(ink, pet, camera);
    drawStars(ink, pet, camera);
  });
}
