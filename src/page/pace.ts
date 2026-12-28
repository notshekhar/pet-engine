/**
 * How often each pet is drawn. Every picture costs battery, so one is only made when there is something new on it to see:
 * at every tick for a pet that runs, and now and then for one that only breathes. They share the ticks, because a frame
 * with two of them on it costs less than two frames.
 */
import { bodyOf } from "../engine/animals";
import type { Pet } from "../engine/pet";
import { HEAD } from "../engine/skeleton";
import { type Vec, minus } from "../engine/vectors";
import type { PetLife } from "../life/life";

/** Milliseconds from tick to tick. Screens can do 120 a second; a pet need not. */
export const TICK = 1000 / 60;

/**
 * Ticks between two pictures, for whatever moves at least this fast over the page, in points per second: no more than a
 * few points from one picture to the next. Each number of ticks is a multiple of the one before it, so that they fall together.
 * Only a real run is worth every tick: with five pets there is always one that trots, and it woke the computer sixty times a second for all of them.
 */
const PACES = [{ from: 160, ticks: 1 }, { from: 14, ticks: 2 }, { from: 2.5, ticks: 4 }, { from: 0, ticks: 8 }] as const;
type Ticks = (typeof PACES)[number]["ticks"];

/** Legs, ears and tails swing to and fro, and the eye follows the body: they may jump further. */
const LIMB_COUNTS = 0.35;

/** How one was when it was last looked at. */
interface Looked {
  readonly at: number;
  readonly joints: readonly Vec[];
  /** In cm a second. */
  readonly speed: number;
}

const length = ([x, y, z]: Vec): number => Math.hypot(x, y, z);

function jointsMoved(joints: readonly Vec[], before: readonly Vec[]): number {
  return joints.reduce((most, joint, i) => Math.max(most, length(minus(joint, before[i]!)) * (i <= HEAD ? 1 : LIMB_COUNTS)), 0);
}

/** Lids, pupils and mouths move without any joint. In cm a second. */
function faceSpeed(pet: Pet): number {
  const { eyes, mouth, pupil, gaze } = pet;
  const { tall } = bodyOf(pet).eye;
  return tall * pet.size * Math.max(...[eyes, mouth, pupil, gaze.x, gaze.y].map(({ v }) => Math.abs(v)));
}

const woolSpeed = ({ wool }: Pet): number => (wool.is && wool.still === 0 ? length([wool.vx, wool.vy, wool.vz]) : 0);

/** What moves by itself, whatever the pet does: words that rise, a butterfly, stars. The slow z of one that sleeps does not count. */
const hasCompany = ({ puffs, butterfly, bubbles, box, prop, spell, limp }: Pet): boolean => Boolean(puffs.some(({ says }) => says !== "z") || butterfly || bubbles.length || box || prop || spell || limp > 0);

/** It goes where your hand goes, or falls. Its next move may be a sudden one. */
const isLoose = ({ hold, loose, inAir, carry }: Pet): boolean => Boolean(hold || loose || inAir || carry);

function ticksOf(pet: Pet, pointsPerSecond: number): Ticks {
  if (isLoose(pet)) return 1;
  const { ticks } = PACES.find(({ from }) => pointsPerSecond >= from)!;
  return hasCompany(pet) && ticks > 2 ? 2 : ticks;
}

export class Pacing {
  #tick = 0;
  readonly #looked = new WeakMap<Pet, Looked>();
  /** At which tick each was last drawn. */
  readonly #drawn = new WeakMap<Pet, number>();
  /** All of them are drawn, whatever they do. */
  #isHurried = true;

  /** Something happened that no pet may be late for. */
  hurry(): void {
    this.#isHurried = true;
  }

  /** Who is to be drawn at this time, in milliseconds. */
  due({ pets, view }: PetLife, now: number): ReadonlySet<Pet> {
    this.#tick = Math.round(now / TICK);
    for (const pet of pets) this.#look(pet, now);
    const due = new Set(pets.filter((pet) => this.#isHurried || this.#nextOf(pet, view.scale) <= this.#tick));
    this.#isHurried = false;
    for (const pet of due) this.#drawn.set(pet, this.#tick);
    return due;
  }

  /** Milliseconds from `now` until somebody is due again. */
  wait({ pets, view, isAstir }: PetLife, now: number): number {
    const next = isAstir || this.#isHurried ? this.#tick + 1 : Math.min(...pets.map((pet) => this.#nextOf(pet, view.scale)));
    return Math.max(1, next * TICK - now);
  }

  #look(pet: Pet, now: number): void {
    const before = this.#looked.get(pet);
    const joints = pet.joints.map(([x, y, z]): Vec => [x, y, z]);
    // Whoever has just come is looked at again at once.
    const speed = before && now > before.at ? jointsMoved(joints, before.joints) / ((now - before.at) / 1000) : Infinity;
    this.#looked.set(pet, { at: now, joints, speed: Math.max(speed, faceSpeed(pet), woolSpeed(pet)) });
  }

  #nextOf(pet: Pet, scale: number): number {
    const [drawn, looked] = [this.#drawn.get(pet), this.#looked.get(pet)];
    if (drawn === undefined || !looked) return this.#tick;
    const ticks = ticksOf(pet, looked.speed * scale);
    return (Math.floor(drawn / ticks) + 1) * ticks;
  }
}
