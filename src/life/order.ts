/** What is in front of what, when several pets and their toys are in one place. */
import type { Pet } from "../engine/pet";

/** A pet, or what it plays with. */
export interface Thing {
  readonly what: "pet" | "wool";
  /** Whose. */
  readonly pet: Pet;
}

/** Two that are this much nearer or farther than each other change places, in cm. With less they would do so with every breath. */
const NEARER = 2;

/** It sits on another one, and is seen in front of it. */
const ON_TOP = 20;

/** You hold it: it is between you and all the others. */
const isInHand = ({ what, pet }: Thing): boolean => pet.hold?.what === what;
const depthOf = (thing: Thing): number => (isInHand(thing) ? Infinity : thing.what === "pet" ? thing.pet.z + (thing.pet.mate?.isBelow ? ON_TOP : 0) : thing.pet.wool.z);
/** It has it in its mouth: nobody else can be between the two. */
const isCarried = ({ what, pet }: Thing): boolean => what === "wool" && pet.hasWool;
const isThere = ({ what, pet }: Thing): boolean => what === "pet" || pet.wool.is !== null;

/** Remembers who was in front: two that are as near as each other stay as they are. */
export class DepthOrder {
  #things: readonly Thing[] = [];

  /** The farthest first. */
  of(pets: readonly Pet[]): readonly Thing[] {
    const known = this.#things.filter(({ pet }) => pets.includes(pet));
    const newcomers = pets.filter((pet) => !known.some((thing) => thing.pet === pet)).flatMap((pet): Thing[] => [{ what: "pet", pet }, { what: "wool", pet }]);
    const all = [...known, ...newcomers];
    const free = byDepth(all.filter((thing) => !isCarried(thing)));
    this.#things = free.flatMap((thing) => [thing, ...all.filter((toy) => isCarried(toy) && thing.what === "pet" && toy.pet === thing.pet)]);
    return this.#things.filter(isThere);
  }
}

function byDepth(things: readonly Thing[]): Thing[] {
  const order: Thing[] = [];
  for (const thing of things) {
    let place = order.length;
    while (place > 0 && depthOf(order[place - 1]!) > depthOf(thing) + NEARER) place--;
    order.splice(place, 0, thing);
  }
  return order;
}
