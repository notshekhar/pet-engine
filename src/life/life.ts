/**
 * The pets' life: all of them in one room, that goes on when the room or who is in it is changed. This is what an app
 * embeds: it says what there is to stand on, where the pointer is and what is to be heard. Knows no page.
 */
import { type View, look } from "../draw/camera";
import { type PetKind, sizeOf } from "../engine/animals";
import { type Cage, isCageMoving, LOCK_SIZE, lockOf, newCage, roomWith, sceneOfCage } from "../engine/cage";
import { type Company, hear, letOut, lockIn, loseCage, newCompany, notice, stepCompany, surprise } from "../engine/company";
import { type Crossing, dropFromFloor, dropIn, stepOntoFloor } from "../engine/crossing";
import { newPet } from "../engine/newPet";
import type { Pet } from "../engine/pet";
import { bottomAt, withinScreens } from "../engine/screens";
import { HEAD, STEP } from "../engine/skeleton";
import { type Input, applyInput, changeWorld } from "../engine/step";
import type { Surprise, SurpriseName } from "../engine/surprises";
import { worldAt } from "../engine/surprises/place";
import { type Surface, type World, baseOf, homeIn, surfaceUnder } from "../engine/surfaces";
import { woolSize } from "../engine/thread";
import { colourToys } from "../engine/toys";
import { type Vec, clamp } from "../engine/vectors";
import type { Beat, SoundName, Tune } from "../engine/sounds/heard";
import { DepthOrder, type Thing } from "./order";
import { type PetRoom, type PetSize, type Place, placeOf, spotAt } from "./room";

/** After a pause, for a slow computer, or one that slept, it goes on from where it was instead of catching up. */
const LONGEST_FRAME = 0.2;
/** The pointer is on something of a cat when it is this near, in cm. */
const NEAR_BODY = 6;
const NEAR_LIMB = 3;
/** A quick mouse is seen from this far away, in cm. */
const SEES_MOUSE = 90;
/** The wool of a cat lies this far beside it when it comes. */
const WOOL_BESIDE = 32;
/** Room for its body at the ends of what it is put on. */
const FROM_EDGE = 20;

export interface LifeOptions {
  /** Who is there: one of each kind, and at least one. */
  readonly kinds: readonly PetKind[];
  readonly size: PetSize;
  /** They run to the points they are told, over the whole page. Otherwise they live on its surfaces. */
  readonly follows: boolean;
  /** They are locked in a cage (engine/cage.ts). Then they follow nobody. */
  readonly inCage: boolean;
}

/** Something to be heard, and where on the page it comes from. */
export interface PetSound {
  readonly what: SoundName;
  readonly x: number;
  readonly y: number;
  readonly beat: Beat | null;
  /** What the music is like. Told every second, they dance to each part of a song as it comes. */
  readonly tune?: Tune | null;
}

export type Touched =
  | Thing
  /** The lock of their cage. */
  | { readonly what: "lock"; readonly pet: null };

/** From one to the next where they begin, in cm. Many of them on a small Dock stand closer. */
const BESIDE = 70;
/** Where the first, the second and so on begin, from the middle of their home: to the right, to the left, further to the right. */
const placeOfNumber = (i: number, beside: number): number => Math.ceil(i / 2) * beside * (i % 2 ? 1 : -1);

/** Any number that makes two pets that begin together think of different things. */
const SEEDS_APART = 7919;

/** In another one of these nothing is where it was. */
const extentOf = ({ width, height, left, top, screens }: PetRoom): string => JSON.stringify([width, height, left, top, screens]);

export class PetLife {
  #room: PetRoom;
  #place: Place;
  readonly #company: Company;
  readonly #order = new DepthOrder();
  readonly #seed: number;
  #options: LifeOptions;
  #owed = 0;

  constructor(room: PetRoom, options: LifeOptions, seed: number) {
    this.#room = room;
    this.#options = options;
    this.#place = placeOf(room, options);
    this.#seed = seed;
    const { kinds, inCage } = options;
    // They were locked in when they were last seen.
    const cage = inCage ? newCage(kinds.map(sizeOf), this.#place.world, true) : null;
    const world = roomWith(cage, this.#place.world);
    this.#company = newCompany(kinds.map((kind, i) => this.#newcomer(kind, i, kinds.length, world)));
    this.#company.cage = cage;
    colourToys(this.pets);
  }

  /** The first one: the one that speaks for the app, and that the pointer leads. */
  get pet(): Pet {
    return this.pets[0]!;
  }

  get pets(): readonly Pet[] {
    return this.#company.pets;
  }

  /** All of them and their toys, the farthest first. This is how they are drawn, and what you touch when two are in one place. */
  get fromBackToFront(): readonly Thing[] {
    return this.#order.of(this.pets);
  }

  /** What happens to them right now, if anything does. */
  get surprise(): Surprise | null {
    return this.#company.surprise;
  }

  /** Lets something happen, because you asked for it. */
  surpriseThem(name?: SurpriseName): void {
    surprise(this.#company, this.#place.world, name);
  }

  /** Something is to be heard. */
  hear({ what, x, y, beat, tune = null }: PetSound): void {
    const spot = spotAt(this.view, x, y);
    hear(this.#company, { what, beat, tune, at: [spot.x, spot.y, 0] }, this.#place.world);
  }

  /** What they are locked in, or about to be. */
  get cage(): Cage | null {
    return this.#company.cage;
  }

  /** How high the screen is that they are locked in on, in cm. */
  get sky(): number {
    const { world } = this.#place;
    return this.cage ? sceneOfCage(this.cage, world).top : world.top;
  }

  /** What happens to them, if it is to be seen on this one of the room's screens: it comes in from the sides of its own. */
  surpriseOn(screen: number): Surprise | null {
    return this.surprise && this.#isIn(worldAt(this.#company.place, this.#place.world), screen) ? this.surprise : null;
  }

  cageOn(screen: number): Cage | null {
    return this.cage && this.#isIn(sceneOfCage(this.cage, this.#place.world), screen) ? this.cage : null;
  }

  #isIn({ screens: some }: World, screen: number): boolean {
    const all = this.#place.world.screens;
    return !all || !some || some.includes(all[screen]!);
  }

  /** Something in here moves that is no pet. */
  get isAstir(): boolean {
    return this.surprise !== null || (this.cage !== null && isCageMoving(this.cage));
  }

  /** The room they are in: all there is, or their cage. */
  get world(): World {
    return roomWith(this.cage, this.#place.world);
  }

  get view(): View {
    return this.#place.view;
  }

  /** At home, beside the others: number `i` of `count`. */
  #newcomer(kind: PetKind, i: number, count: number, world = this.world): Pet {
    const { surfaces, depth, left, right } = world;
    const home = baseOf(surfaces) ?? { from: left, to: right, y: 0 };
    // A floor can go on over several screens. They come on the first of them.
    const on = world.screens?.find((screen) => screen.left < home.to && screen.right > home.from) ?? world;
    const [start, end] = [Math.max(home.from, on.left), Math.min(home.to, on.right)];
    const [from, to] = [start + FROM_EDGE, end - FROM_EDGE];
    const beside = Math.min(BESIDE, Math.max(0, to - from) / count);
    const x = clamp((start + end) / 2 + placeOfNumber(i, beside), Math.min(from, to), Math.max(from, to));
    return this.#newPet(kind, x, depth / 2, home.y, this.#seed + i * SEEDS_APART, world);
  }

  #newPet(kind: PetKind, x: number, z: number, floor: number, seed: number, world = this.world): Pet {
    const { right } = withinScreens(world, x, floor);
    const beside = WOOL_BESIDE * sizeOf(kind);
    const wool = x + beside < right - FROM_EDGE ? x + beside : x - beside;
    return newPet({ kind, x, z, floor, seed, wool: { x: wool, z } });
  }

  /** The same life in another room: what moved a little takes the pet along, and what is gone lets it fall. */
  enter(room: PetRoom): PetLife {
    if (extentOf(room) !== extentOf(this.#room)) return this.#moved(room, this.#options);
    const next = placeOf(room, this.#options);
    // A shut cage takes along whoever is in it.
    if (this.cage?.part !== "shut") for (const pet of this.pets) changeWorld(pet, this.world, next.world);
    this.#noticeWindows(this.#place.world, next.world);
    this.#place = next;
    this.#room = room;
    return this;
  }

  /** One that opens or closes is something to look at. Their home is not: they run to it, or fall off it. */
  #noticeWindows({ surfaces: before }: World, { surfaces: after }: World): void {
    const newIn = (all: readonly Surface[], others: readonly Surface[]): Surface | undefined =>
      all.find((one) => one !== homeIn(all) && !others.some(({ id }) => id === one.id));
    const changed = newIn(after, before) ?? newIn(before, after);
    if (changed) notice(this.#company, (changed.from + changed.to) / 2, changed.y);
  }

  /** The mouse shot past here. Only whoever is near looks up. */
  startle(x: number, y: number): void {
    const { depth } = this.world;
    const spot = spotAt(this.view, x, y);
    if (!depth && this.pets.some((pet) => Math.hypot(pet.x - spot.x, pet.floor - spot.y) < SEES_MOUSE)) notice(this.#company, spot.x, spot.y);
  }

  /** Another size is new pets right where the old ones were. Another way of living, or other company, is not. */
  become(options: LifeOptions): PetLife {
    const { size, follows, inCage } = this.#options;
    if (options.size !== size) return this.#moved(this.#room, options);
    this.#options = options;
    if (options.follows !== follows) this.#cross();
    this.#welcome(options.kinds);
    if (options.inCage && !inCage) lockIn(this.#company, this.#place.world);
    if (!options.inCage && inCage) letOut(this.#company);
    return this;
  }

  /** Whoever is still wanted stays who it is. A new one takes the place of one that goes, or else drops in from above. */
  #welcome(kinds: readonly PetKind[]): void {
    const leaving = this.pets.filter(({ kind }) => !kinds.includes(kind));
    this.#company.pets = kinds.map((kind, i) => this.pets.find((pet) => pet.kind === kind) ?? this.#inPlaceOf(leaving.shift(), kind) ?? this.#dropped(kind, i, kinds.length));
    colourToys(this.pets);
  }

  #inPlaceOf(old: Pet | undefined, kind: PetKind): Pet | null {
    if (!old) return null;
    const pet = this.#newPet(kind, old.x, old.z, old.floor, old.seed);
    pet.mood = old.mood;
    return pet;
  }

  #dropped(kind: PetKind, i: number, count: number): Pet {
    const pet = this.#newcomer(kind, i, count);
    // On the large floor there is no above: it comes running.
    if (!this.world.depth) dropIn(pet, this.world);
    return pet;
  }

  /** Between walking on the edges of things and following the pointer. */
  #cross(): void {
    // No cage is as large as the floor on which they follow you.
    if (this.cage) loseCage(this.#company);
    const { world, pets } = this;
    const next = placeOf(this.#room, this.#options);
    const crossings = pets.map((pet) => this.#crossingTo(pet, next));
    this.#place = next;
    pets.forEach((pet, i) => (next.world.depth ? stepOntoFloor(pet, crossings[i]!, world) : dropFromFloor(pet, crossings[i]!, next.world)));
  }

  #crossingTo({ x, z, floor, wool, size }: Pet, { world, view }: Place): Crossing {
    const from = ([px, py, pz]: Vec): Vec => {
      const spot = spotAt(view, ...this.onPage([px, py, pz]));
      return world.depth ? [spot.x - px, -py, clamp(spot.z, 0, world.depth) - pz] : [spot.x - px, spot.y - py, -pz];
    };
    // Both are measured where they touch the floor.
    return { pet: from([x, floor, z]), wool: from([wool.x, wool.y - woolSize(wool) * size, wool.z]) };
  }

  #moved(room: PetRoom, options: LifeOptions): PetLife {
    const life = new PetLife(room, options, this.#seed);
    life.#company.pets = life.pets.map((pet) => {
      const old = this.pets.find(({ kind }) => kind === pet.kind);
      return old ? life.#sameSpot(old, this.onPage([old.x, old.floor, old.z])) : pet;
    });
    colourToys(life.pets);
    return life;
  }

  /** One like it, where it was on the page. */
  #sameSpot({ kind, seed, mood }: Pet, [x, y]: readonly [number, number]): Pet {
    const { view } = this;
    const spot = spotAt(view, x, y);
    // The screen it was on can be gone. Then it is at the edge of the nearest.
    const world = withinScreens(this.world, spot.x, spot.y);
    const at = clamp(spot.x, world.left + FROM_EDGE, world.right - FROM_EDGE);
    const under = surfaceUnder(world.surfaces, at, spot.y + FROM_EDGE)?.y ?? bottomAt(world, at, spot.y);
    const pet = world.depth ? this.#newPet(kind, at, clamp(spot.z, 0, world.depth), 0, seed) : this.#newPet(kind, at, 0, under, seed);
    pet.mood = mood;
    return pet;
  }

  /** What time it is where you are. */
  tellHour(hour: number): void {
    for (const pet of this.pets) if (pet.hour !== hour) this.tell({ kind: "hour", hour }, pet);
  }

  tell(input: Input, pet = this.pet): void {
    applyInput(pet, input, this.world);
  }

  advance(seconds: number): void {
    this.#owed += Math.min(seconds, LONGEST_FRAME);
    for (; this.#owed >= STEP; this.#owed -= STEP) stepCompany(this.#company, this.#place.world);
  }

  /** Where something in the room is on the page. */
  onPage(point: Vec): readonly [x: number, y: number] {
    const { left, floor, scale, camera } = this.view;
    const [x, y] = look(camera, point);
    return [left + (x - camera.x) * scale, floor + y * scale];
  }

  /** What there is to touch at a point of the page. */
  touchedAt(x: number, y: number): Touched | null {
    const isNear = (point: Vec, reach: number): boolean => {
      const [px, py] = this.onPage(point);
      return Math.hypot(px - x, py - y) < reach * this.view.scale;
    };
    if (this.cage?.part === "shut" && isNear(lockOf(this.cage), LOCK_SIZE)) return { what: "lock", pet: null };
    const isTouched = ({ what, pet: { wool, joints, size } }: Thing): boolean =>
      what === "wool" ? isNear([wool.x, wool.y, wool.z], (woolSize(wool) + NEAR_LIMB) * size) : joints.some((joint, i) => isNear(joint, (i <= HEAD ? NEAR_BODY : NEAR_LIMB) * size));
    return this.fromBackToFront.findLast(isTouched) ?? null;
  }
}
