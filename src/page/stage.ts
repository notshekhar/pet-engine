/**
 * Draws the pets and their wool, each on a small canvas that moves with it. One
 * canvas as large as the screen would be redrawn in full for every step.
 */
import type { Pet } from "../engine/pet";
import { PET_SHEET, drawPet, petCorner } from "../draw/pet";
import { type View, inWorld } from "../draw/camera";
import { PetPainter } from "../draw/painter";
import { drawWool, woolBox } from "../draw/wool";
import { cageBox, drawCage } from "../draw/cage";
import { drawSurprise, surpriseBox } from "../draw/surprise";
import { type Cage, isCageMoving } from "../engine/cage";
import type { Surprise } from "../engine/surprises";
import { LayerSheets } from "./layerSheets";
import type { PetLife } from "../life/life";
import { Sheet, grown } from "./sheet";

/** Seconds after which wool that lies still need not be drawn again. */
const STILL_AFTER = 0.3;

export class Stage {
  readonly #painter = new PetPainter();
  readonly #parent: HTMLElement;
  readonly #surprise: LayerSheets;
  readonly #cage: LayerSheets;
  /** The cage as it was last drawn, once it stands still. */
  #settled: string | null = null;
  #places: Place[] = [];

  constructor(parent: HTMLElement) {
    this.#parent = parent;
    this.#surprise = new LayerSheets(parent);
    this.#cage = new LayerSheets(parent, "cage-");
  }

  draw({ pets, view, surprise, cage, sky }: PetLife, density: number, showsSkeleton: boolean): void {
    this.#drawSurprise(surprise, view, density);
    this.#drawCage(cage, sky, view, density);
    while (this.#places.length < pets.length) this.#places.push(new Place(this.#parent, this.#painter, this.#places.length));
    for (const place of this.#places.splice(pets.length)) place.remove();
    pets.forEach((pet, i) => this.#places[i]!.draw(pet, view, density, showsSkeleton));
  }

  #drawSurprise(surprise: Surprise | null, view: View, density: number): void {
    if (!surprise) return this.#surprise.clear();
    const { camera } = view;
    this.#surprise.draw({ box: surpriseBox(surprise, camera), draw: (ink, layer) => drawSurprise(ink, surprise, camera, layer) }, view, density);
  }

  /** `sky`: how high the screen is, where its rope comes from. */
  #drawCage(cage: Cage | null, sky: number, view: View, density: number): void {
    if (!cage) {
      this.#settled = null;
      return this.#cage.clear();
    }
    const { x, y, wide } = cage;
    const now = isCageMoving(cage) ? null : [x, y, wide, view.floor, view.scale, density].join();
    if (now && now === this.#settled) return;
    this.#settled = now;
    const { camera } = view;
    this.#cage.draw({ box: cageBox(cage, camera, sky), draw: (ink, layer) => drawCage(ink, cage, camera, layer, sky) }, view, density);
  }
}

/** Where one pet and its wool are drawn. */
class Place {
  readonly #painter: PetPainter;
  /** Which of them it is: that is the colour of its wool. */
  readonly #number: number;
  readonly #wool: Sheet;
  readonly #pet: Sheet;
  /** The wool that lies where it was last drawn. */
  #settled: Pet["wool"] | null = null;

  constructor(parent: HTMLElement, painter: PetPainter, number: number) {
    this.#number = number;
    this.#painter = painter;
    this.#wool = new Sheet("wool", parent);
    this.#pet = new Sheet("pet", parent);
  }

  remove(): void {
    this.#wool.remove();
    this.#pet.remove();
  }

  draw(pet: Pet, view: View, density: number, showsSkeleton: boolean): void {
    this.#drawWool(pet, view, density);
    const corner = petCorner(pet, view);
    const size = PET_SHEET * view.scale;
    this.#pet.prepare(corner.x, corner.y, size, size, density);
    drawPet(this.#pet.ink, pet, view, this.#painter, showsSkeleton);
  }

  #drawWool(pet: Pet, view: View, density: number): void {
    this.#wool.putBehind(!pet.hasWool && pet.wool.z < pet.z - 2);
    if (this.#settled === pet.wool && pet.wool.still > STILL_AFTER) return;
    this.#settled = pet.wool.still > STILL_AFTER ? pet.wool : null;
    const { left, top, right, bottom } = woolBox(pet, view.camera);
    const corner = { x: view.left + (left - view.camera.x) * view.scale, y: view.floor + top * view.scale };
    this.#wool.prepare(corner.x, corner.y, grown((right - left) * view.scale), grown((bottom - top) * view.scale), density);
    inWorld(this.#wool.ink, view, corner, () => drawWool(this.#wool.ink, pet, view.camera, this.#number));
  }
}
