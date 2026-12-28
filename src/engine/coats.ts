/** How an animal is coloured: the inks of its fur, and what is painted on it. */
import type { Vec } from "./vectors";

/** Which of the coat's inks a mark is painted with. */
export const DARK = 0;
export const LIGHT = 1;
export const EXTRA = 2;

/** Something painted on the fur: a cone with round ends, in the head's or the body's own directions. */
export interface Mark {
  readonly from: Vec;
  readonly to: Vec;
  readonly wide: number;
  readonly narrow?: number;
  readonly ink?: typeof DARK | typeof LIGHT | typeof EXTRA;
  /** On the other side too. */
  readonly both?: boolean;
  /** How soft its edge is, below 1. */
  readonly soft?: number;
  /** Also on what is turned away from you, for ears, which are thin. */
  readonly isAlways?: boolean;
}

/** Tones go from -1, the light ink, over 0, the base, to 1, the dark one. */
export interface Coat {
  readonly base: string;
  readonly dark: string;
  readonly light?: string;
  readonly extra?: string;
  /** Where one part of the body covers another. */
  readonly crease: string;
  readonly eye: string;
  readonly glow: string;
  readonly rim?: string;
  readonly lid: string;
  readonly nose: string;
  /** Two of them on the end of the snout in this ink, and no button of a nose. */
  readonly nostrils?: string;
  /** Hairs that hang from under its nose. */
  readonly whiskers?: string;
  readonly tendrils?: string;
  /** The light on the robot that carries it, as `r g b`. */
  readonly lamp?: string;
  /** Its wings let the light through: at the shoulder, and at the tips. */
  readonly wings?: readonly [string, string];
  readonly snout?: number;
  /** One tone, or one for each ear. */
  readonly ears?: number | readonly [number, number];
  readonly legs?: number;
  readonly paws?: number;
  /** Nails that are lighter than its feet. */
  readonly nails?: boolean;
  /** Its front legs above the knee. */
  readonly arms?: number;
  /** Rings round each leg, in the dark ink: 0 is the knee, 1 the heel. */
  readonly bands?: readonly number[];
  readonly mane?: number;
  readonly horns?: number;
  /** What is on its body is then painted on its shell. */
  readonly shell?: number;
  readonly disc?: number;
  readonly tail?: (bone: number) => number;
  /** `[ahead, up, side]` from the middle of the skull. */
  readonly onHead?: readonly Mark[];
  /** `[along, up, side]`: along the spine from the hips, 0, to the chest, 1; the others in cm. */
  readonly onBody?: readonly Mark[];
  /** `[along, back, side]`: along the neck from the chest, 0, to the head, 1; the others in cm. */
  readonly onNeck?: readonly Mark[];
}

export const LID = "#33211a";

/** Tabby stripes: over the back on both sides, and three on the forehead. */
export const TABBY = {
  onBody: [0.02, 0.3, 0.58, 0.86].map((part): Mark => ({ from: [part, 4.3, 1], to: [part + 0.03, 1.4, 4.1], wide: 0.85, narrow: 0.25, both: true })),
  onHead: [-1.7, 0, 1.7].map((side): Mark => ({ from: [1.9, 5.5, side], to: [4.6, 3.4, side * 0.75], wide: 0.6, narrow: 0.25 })),
  tail: (i: number) => (i % 4 > 1 ? 1 : 0),
};

/** A white front: from under the chin down the chest. */
export const BIB: Mark = { from: [1.3, 2.2, 0], to: [1.25, -2.2, 0], wide: 2.3, narrow: 2, ink: LIGHT, soft: 0.5 };

/** A light muzzle: `[ahead, down]` is where it sits. */
export const muzzle = (ahead: number, down: number, wide: number): Mark => ({ from: [ahead, -down, -wide * 0.55], to: [ahead, -down, wide * 0.55], wide, ink: LIGHT, soft: 0.25 });
