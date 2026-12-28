/**
 * Draws the pets and their wool, each on a small canvas that moves with it. One
 * canvas as large as the screen would be redrawn in full for every step.
 */
import type { Pet } from "../engine/pet";
import { type Stamp, drawPet, drawUnder, drawWords, petCorner, petPicture, sheetSize } from "../draw/pet";
import type { Picture } from "../draw/picture";
import { inOwnUnits } from "../engine/ownUnits";
import { type View, inWorld, viewFor } from "../draw/camera";
import { PetPainter } from "../draw/painter";
import { drawToy, woolBox } from "../draw/wool";
import { cageBox, drawCage } from "../draw/cage";
import { drawSurprise, surpriseBox } from "../draw/surprise";
import { type Cage, isCageMoving } from "../engine/cage";
import type { Surprise } from "../engine/surprises";
import { LayerSheets } from "./layerSheets";
import type { PetLife } from "../life/life";
import type { Thing } from "../life/order";
import type { PetScreen } from "../life/room";
import { Sheet, grown } from "./sheet";

/** From the back to the front. The pets and their toys are in between, one over the other (life/order.ts). */
const LAYERS = { cageBehind: 0, behind: 1, shadows: 2, first: 3, before: 1000, cageBefore: 1001, words: 1002 } as const;

/** One place in the page for all of it: whatever else is on the page is in front of all of them, or behind. */
function newTheatre(parent: HTMLElement): HTMLElement {
  const theatre = document.createElement("div");
  Object.assign(theatre.style, { position: "absolute", inset: "0", zIndex: "1", isolation: "isolate", pointerEvents: "none" });
  parent.append(theatre);
  return theatre;
}

/** Seconds after which wool that lies still need not be drawn again. */
const STILL_AFTER = 0.3;

/** One of the room's screens: which one, and where it is. */
export interface OneScreen {
  readonly index: number;
  readonly box: PetScreen;
}

const isIn = ({ x, y, width, height }: PetScreen, left: number, top: number, right: number, bottom: number): boolean => right > x && left < x + width && bottom > y && top < y + height;

/** Whether any of a pet, its shadow or its wool is to be seen on this screen. */
function isOn(pet: Pet, view: View, box: PetScreen): boolean {
  const { x, y } = petCorner(pet, view);
  const size = sheetSize(view);
  if (isIn(box, x, y, x + size, y + size)) return true;
  if (!pet.wool.is) return false;
  const { left, top, right, bottom } = woolBox(pet, view.camera);
  const across = (cm: number): number => view.left + (cm - view.camera.x) * view.scale;
  const down = (cm: number): number => view.floor + cm * view.scale;
  return isIn(box, across(left), down(top), across(right), down(bottom));
}

export class Stage {
  /** When this is only one of the room's screens: what is not to be seen on it is not drawn. */
  screen: OneScreen | null = null;
  readonly #painter: PetPainter;
  readonly #parent: HTMLElement;
  readonly #surprise: LayerSheets;
  readonly #cage: LayerSheets;
  /** The cage as it was last drawn, once it stands still. */
  #settled: string | null = null;
  readonly #places = new Map<Pet, Place>();

  /** Several stages can share a painter. */
  constructor(parent: HTMLElement, painter = new PetPainter()) {
    this.#painter = painter;
    this.#parent = newTheatre(parent);
    this.#surprise = new LayerSheets(this.#parent, { behind: LAYERS.behind, before: LAYERS.before });
    this.#cage = new LayerSheets(this.#parent, { behind: LAYERS.cageBehind, before: LAYERS.cageBefore });
  }

  /** `due`: only these have to be drawn anew (pace.ts), and whoever has just come onto this screen. */
  draw(life: PetLife, density: number, showsSkeleton: boolean, due: ReadonlySet<Pet> = new Set(life.pets)): void {
    const { fromBackToFront, view, sky } = life;
    const { screen } = this;
    this.#drawSurprise(screen ? life.surpriseOn(screen.index) : life.surprise, view, density);
    this.#drawCage(screen ? life.cageOn(screen.index) : life.cage, sky, view, density);
    const pets = screen ? life.pets.filter((pet) => inOwnUnits(pet, () => isOn(pet, viewFor(view, pet.size), screen.box))) : life.pets;
    const newHere = pets.filter((pet) => !this.#places.has(pet));
    this.#makeRoomFor(pets, newHere);
    const layerOf = (pet: Pet, what: Thing["what"]): number => LAYERS.first + fromBackToFront.findIndex((thing) => thing.pet === pet && thing.what === what);
    const pictures = this.#paint(pets.filter((pet) => due.has(pet) || newHere.includes(pet)), view, density);
    pets.forEach((pet) => {
      const place = this.#places.get(pet)!;
      place.stand(layerOf(pet, "pet"), layerOf(pet, "wool"));
      const picture = pictures.get(pet);
      if (!picture) return;
      const stamp: Stamp = (ink, left, top, wide) => this.#painter.stamp(ink, picture, left, top, wide);
      inOwnUnits(pet, () => place.draw(pet, viewFor(view, pet.size), density, showsSkeleton, stamp));
    });
  }

  #makeRoomFor(pets: readonly Pet[], newHere: readonly Pet[]): void {
    for (const [pet, place] of this.#places) {
      if (pets.includes(pet)) continue;
      place.remove();
      this.#places.delete(pet);
    }
    for (const pet of newHere) this.#places.set(pet, new Place(this.#parent));
  }

  /** All of them at once, before any of them is put on its own canvas. */
  #paint(pets: readonly Pet[], view: View, density: number): ReadonlyMap<Pet, Picture> {
    const pictures = new Map(pets.map((pet) => {
      const own = viewFor(view, pet.size);
      return [pet, inOwnUnits(pet, () => petPicture(pet, own, Math.ceil(sheetSize(own) * density)))];
    }));
    this.#painter.paint([...pictures.values()]);
    return pictures;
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

/** Where one pet and its wool are drawn. Both, and the view of them, are in the pet's own units. */
class Place {
  /** Only while there is something to draw on it. */
  #wool: Sheet | null = null;
  #words: Sheet | null = null;
  #woolLayer: number = LAYERS.first;
  readonly #parent: HTMLElement;
  readonly #shadow: Sheet;
  readonly #pet: Sheet;
  /** The wool that lies where it was last drawn. */
  #settled: Pet["wool"] | null = null;

  constructor(parent: HTMLElement) {
    this.#parent = parent;
    this.#shadow = new Sheet("shadow", parent, LAYERS.shadows);
    this.#pet = new Sheet("pet", parent, LAYERS.first);
  }

  remove(): void {
    for (const sheet of [this.#wool, this.#words, this.#shadow, this.#pet]) sheet?.remove();
  }

  /** In front of whom each of the two is now. */
  stand(petLayer: number, woolLayer: number): void {
    this.#pet.layer = petLayer;
    this.#woolLayer = woolLayer;
  }

  draw(pet: Pet, view: View, density: number, showsSkeleton: boolean, stamp: Stamp): void {
    this.#drawWool(pet, view, density);
    this.#drawWords(pet, view, density);
    this.#prepare(this.#shadow, pet, view, density);
    drawUnder(this.#shadow.ink, pet, view);
    this.#prepare(this.#pet, pet, view, density);
    drawPet(this.#pet.ink, pet, view, stamp, showsSkeleton);
  }

  /** Right where the pet is. */
  #prepare(sheet: Sheet, pet: Pet, view: View, density: number): void {
    const { x, y } = petCorner(pet, view);
    const size = sheetSize(view);
    sheet.prepare(x, y, size, size, density);
  }

  #drawWords(pet: Pet, view: View, density: number): void {
    if (!pet.puffs.length) {
      this.#words?.remove();
      this.#words = null;
      return;
    }
    const sheet = (this.#words ??= new Sheet("words", this.#parent, LAYERS.words));
    this.#prepare(sheet, pet, view, density);
    drawWords(sheet.ink, pet, view);
  }

  #drawWool(pet: Pet, view: View, density: number): void {
    if (!pet.wool.is) {
      this.#wool?.remove();
      this.#wool = null;
      return;
    }
    const sheet = (this.#wool ??= new Sheet("wool", this.#parent, this.#woolLayer));
    sheet.layer = this.#woolLayer;
    if (this.#settled === pet.wool && pet.wool.still > STILL_AFTER) return;
    this.#settled = pet.wool.still > STILL_AFTER ? pet.wool : null;
    const { left, top, right, bottom } = woolBox(pet, view.camera);
    const corner = { x: view.left + (left - view.camera.x) * view.scale, y: view.floor + top * view.scale };
    sheet.prepare(corner.x, corner.y, grown((right - left) * view.scale), grown((bottom - top) * view.scale), density);
    inWorld(sheet.ink, view, corner, () => drawToy(sheet.ink, pet, view.camera));
  }
}
