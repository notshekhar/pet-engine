/** What is on a pet and is not painted with it: a glass box, tendrils, wings. Some of it is behind the pet, and some in front. */
import { animalOf } from "../engine/animals";
import type { Pet } from "../engine/pet";
import type { Camera } from "./camera";
import { withTank } from "./tank";
import { withTendrils } from "./tendrils";
import { withWings } from "./wings";

export function withExtras(ink: CanvasRenderingContext2D, pet: Pet, camera: Camera, draw: () => void): void {
  const { coat } = animalOf(pet.kind);
  withTank(ink, pet, coat, camera, () => withTendrils(ink, pet, coat, camera, () => withWings(ink, pet, coat, camera, draw)));
}
