/**
 * How legs are built. All of them have the same three bones, and what they do with them is what makes a cat, a horse or an
 * elephant: a cat is always a little bent and ready to jump, a horse stands on its toes with its heel high up behind it, and
 * an elephant stands on four columns, with knees that bend forward like yours. A gecko has its legs out to the side, with
 * the knees as high as its back, and what walks like a spider has them out as far and still stands high on them.
 */
export type LimbKind = "paws" | "hooves" | "pillars" | "sprawled" | "spider";

export interface Limb {
  /** Which way the joint in its middle goes when the leg folds: 1 is forward. */
  readonly bends: 1 | -1;
  /** How much of its length it has when it stands. All of it would be locked. */
  readonly straight: number;
  /** How far the toes are in front of a leg that stands, and how far that leg gets from there, in cm, until they are not any more. */
  readonly leans: number;
  readonly until: readonly [number, number];
  /** How far the foot folds back when it is off the floor. */
  readonly curls: number;
  /** Standing, the foot is so much of what the pose says in front of the hip or the shoulder. */
  readonly under: number;
  /** How far out to the side it stands, 1 being right under the hip or the shoulder. */
  readonly spreads: number;
  /** How much of what a cat's leg like it would lift the body it does. */
  readonly rises: number;
}

const UNDER_IT: Pick<Limb, "spreads" | "rises"> = { spreads: 1, rises: 1 };
const PAW: Pick<Limb, "straight" | "leans" | "until" | "curls" | "under" | "spreads" | "rises"> = { ...UNDER_IT, straight: 0.97, leans: 0.6, until: [1, 5], curls: 0, under: 1 };
const HOOF: Pick<Limb, "leans" | "until" | "curls" | "spreads" | "rises"> = { ...UNDER_IT, leans: 0.85, until: [4, 11], curls: 1.1 };
const PILLAR: Pick<Limb, "straight" | "leans" | "until" | "curls" | "spreads" | "rises"> = { ...UNDER_IT, straight: 0.995, leans: 0, until: [4, 11], curls: 0.9 };

export const LIMBS: Readonly<Record<LimbKind, { readonly front: Limb; readonly hind: Limb }>> = {
  /** An elbow points back and a knee forward. */
  paws: { front: { ...PAW, bends: -1 }, hind: { ...PAW, bends: 1 } },
  /** Elbow and knee are up in the body. What you see bend is the wrist in front, and behind the heel: the hock. */
  hooves: { front: { ...HOOF, bends: 1, straight: 0.996, under: 1.2 }, hind: { ...HOOF, bends: -1, straight: 0.925, under: 3.2 } },
  pillars: { front: { ...PILLAR, bends: 1, under: 0.3 }, hind: { ...PILLAR, bends: 1, under: 0.6 } },
  sprawled: { front: { ...PAW, bends: -1, spreads: 3.7, rises: 0.3 }, hind: { ...PAW, bends: 1, spreads: 3.7, rises: 0.3 } },
  spider: { front: { ...PAW, bends: -1, spreads: 2.9, rises: 0.68 }, hind: { ...PAW, bends: 1, spreads: 2.9, rises: 0.68 } },
};

/** Stands on straight legs, right under its body. */
export const isStiff = (kind: LimbKind): boolean => kind === "hooves" || kind === "pillars";

/**
 * The legs as springs that hold the body up: how much they push it for every cm it is too low, and how much they brake it.
 * Straight legs give less than bent ones.
 */
export const SPRINGS: Readonly<Record<LimbKind, { readonly push: number; readonly brake: number }>> = { paws: { push: 900, brake: 42 }, hooves: { push: 2000, brake: 62 }, pillars: { push: 2600, brake: 90 }, sprawled: { push: 900, brake: 42 }, spider: { push: 900, brake: 42 } };
