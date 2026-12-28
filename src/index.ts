/**
 * What an app embeds: the pets' life, and how to draw and touch it on a page.
 * It needs no Electron. The ready-made window over a whole desktop is
 * `pet-engine/desktop/*`.
 */
export { type LifeOptions, PetLife, type PetSound, type Touched } from "./life/life";
export { PET_SIZES, POINTS_PER_CM, type PetRoom, type PetScreen, type PetSize, type PetSurface, spotAt } from "./life/room";

export { ANIMALS, DEFAULT_PET, type PetKind, animalOf, sizeOf, tallnessOf } from "./engine/animals";
export { natureOf } from "./engine/nature";
export type { Mood, News, Pet } from "./engine/pet";
export { HEAD } from "./engine/skeleton";
export type { Beat, SoundName, Style, Tune } from "./engine/sounds/heard";
export type { Input } from "./engine/step";
export type { SurpriseName } from "./engine/surprises";
export { UP, type Vec, add, clamp } from "./engine/vectors";

export { PetPainter } from "./draw/painter";
export { drawPortrait } from "./draw/portrait";
export { Drawing, type DrawingDeps } from "./drawing/drawing";
export { Pacing } from "./page/pace";
export { Stage } from "./page/stage";
export { SurfaceMarks, marksIn } from "./page/surfaceMarks";
export { type At, Touch, type TouchDeps } from "./page/touch";
