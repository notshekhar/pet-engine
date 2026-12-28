/** The animals nobody has at home: from the savanna, the farm, the jungle, the river, the gum trees and the bins. */
import type { Animal } from "./animals";
import { type Build, type BuildChanges, CAT, DOG, bodyWith } from "./bodies";
import { BIB, type Coat, DARK, EXTRA, LID, LIGHT, type Mark, muzzle } from "./coats";
import { type Vec, during } from "./vectors";

export type ZooKind = "lion" | "tiger" | "panther" | "wolf" | "giraffe" | "zebra" | "horse" | "elephant" | "cow" | "pig" | "sheep" | "panda" | "raccoon" | "rat" | "capybara" | "koala";

/** Hoofed: thin legs that end in something small and hard, a long soft face, and eyes that look to the sides. */
const HOOFED: Build = {
  ...CAT, thigh: 6.3, shin: 4, foot: 1.5, paw: 1.35, thickLegs: 0.72, limbs: "hooves", stride: "horse", neckLeans: 1.7, steepest: 0.7, rests: "standing", skull: 4.8, cheeks: 0.85, voice: "neigh",
  eye: { wide: 1.45, tall: 1.7, apart: 0.62, down: -0.12, slit: false },
  snout: { from: [2.8, -1.7], to: [7.4, -3.9], wide: 2.9, narrow: 2.3 },
  ear: { base: [-0.2, 3.7, 2.6], tip: [-0.8, 4.2, 1.2], wide: 1.5, narrow: 0.5, blend: 0.7 },
};
const hoofed = (changes: BuildChanges): Animal["body"] => bodyWith(HOOFED, changes);

/** Thin, with a tuft at the end. It leaves the rump to the back, and hangs down clear of the legs. */
const TUFTED: BuildChanges["tail"] = { bone: 1.35, size: [1.2, 0.75, 0.6, 0.6, 0.65, 1.35, 1.3, 0.5], shape: [0.3, -1.05, -1.6], keeps: 1, fluffs: 0, hangs: [0.9, 1, -0.4] };
const tuft = (i: number): number => during(i, 6, 7);
/** Hair from the root to the tip. */
const FLOWING: BuildChanges["tail"] = { bone: 1.35, size: [1.2, 2, 2.2, 1.9, 0.9], shape: [0.25, -1.05, -1.55], keeps: 1, fluffs: 0, hangs: [0.9, -0.1, -0.9] };

const BIG_CAT: BuildChanges = { stride: "prowl", spine: 13, thigh: 4.4, shin: 4.2, girth: 1.14, thickLegs: 1.2, paw: 2.15, skull: 6.3, cheeks: 1.35, snout: { from: [3.7, -1.8], to: [5, -2.2], wide: 2.9, narrow: 2.5 }, ear: { base: [-0.5, 3.8, 4.2], tip: [-0.3, 3, 1.1], wide: 2.3, narrow: 1.5, blend: 1 }, eye: { wide: 1.6, tall: 1.75, apart: 0.48, slit: false } };

/** A stripe from the back down the side. */
const stripe = (part: number, wide: number, down = -1.5): Mark => ({ from: [part, 4.6, 0.6], to: [part + 0.03, down, 4.4], wide, narrow: wide * 0.4, both: true });
/** A patch on the side. */
const patch = (from: Vec, to: Vec, wide: number, narrow = wide): Mark => ({ from, to, wide, narrow, both: true });

/** What hoofed ones have in common to look at. */
const HOOVES: Pick<Coat, "eye" | "glow" | "rim" | "lid" | "nose" | "paws"> = { eye: "#3b2417", glow: "#8a5d3f", rim: "#1f120b", lid: LID, nose: "#2a1c18", paws: 1 };

export const ZOO: readonly Animal[] = [
  {
    id: "lion", name: "Lion", size: 1.45,
    body: bodyWith(CAT, { ...BIG_CAT, voice: "ROAR!", mane: { round: 8.4, tufts: { count: 13, long: 1.7, wide: 2.5, narrow: 1.2 } }, tail: { ...TUFTED, bone: 1.6 } }),
    coat: { base: "#e2ab5c", dark: "#8c4a1e", light: "#fbead0", crease: "#a4702f", eye: "#e0982b", glow: "#ffd98a", rim: "#3a2010", lid: LID, nose: "#7a3b33", snout: -0.8, tail: tuft, onHead: [{ ...muzzle(5.6, 2.8, 1.8) }] },
  },
  {
    id: "tiger", name: "Tiger", size: 1.5,
    body: bodyWith(CAT, { ...BIG_CAT, voice: "GRRR", tail: { bone: 1.6, size: [1.5, 1.4, 1.35, 1.1] } }),
    coat: {
      base: "#e8842c", dark: "#26190f", light: "#fff6e8", crease: "#9c4f14", eye: "#d9b02e", glow: "#fff09c", rim: "#26140a", lid: LID, nose: "#d4808a", snout: -1, ears: 0.9, tail: (i) => (i % 3 === 2 ? 1 : 0), bands: [0.4, 0.95],
      onHead: [{ from: [3.4, -2.4, 4], to: [1.4, -2.8, 5.6], wide: 2.2, narrow: 1.8, ink: LIGHT, both: true }, ...[-1.8, 0, 1.8].map((side): Mark => ({ from: [2, 5.6, side * 1.3], to: [4.7, 3.6, side * 0.6], wide: 0.65, narrow: 0.25 })), ...[0.6, -1.4].map((up): Mark => ({ from: [1, up, 6.4], to: [3, up - 0.4, 5.4], wide: 0.6, narrow: 0.2, both: true })), { from: [4.7, 2.9, 2.1], to: [4.6, 3, 2.7], wide: 0.75, ink: LIGHT, both: true }],
      onBody: [-0.22, 0, 0.22, 0.44, 0.66, 0.88].map((part) => stripe(part, 0.72)),
    },
  },
  {
    id: "panther", name: "Panther", size: 1.35,
    body: bodyWith(CAT, { ...BIG_CAT, spine: 13.6, girth: 1, thickLegs: 1.04, cheeks: 1.05, skull: 5.9, voice: "rrrr", tail: { bone: 1.85, size: [1.4, 1.25, 1.2, 1] } }),
    // Spots as they are in real life: only there when the light is right.
    coat: { base: "#1d1c24", dark: "#0c0b10", light: "#34323f", crease: "#5b5868", eye: "#c5d837", glow: "#f2ff8f", rim: "#08070a", lid: "#c5d837", nose: "#3a3440", snout: -0.35, onBody: [[0.08, 2.4], [0.26, 0.6], [0.44, 2.8], [0.62, 0.8], [0.8, 2.6], [0.95, 0.4]].map(([part, up]) => patch([part!, up!, 3.6], [part! + 0.02, up! - 0.3, 3.6], 0.8)) },
  },
  {
    id: "wolf", name: "Wolf", size: 1.2,
    body: bodyWith(DOG, { stride: "lope", spine: 12.6, thigh: 4.8, shin: 4.7, girth: 1.02, ruff: 1.35, cheeks: 1.4, paw: 1.95, skull: 5.8, voice: "awoo", pants: false, eye: { wide: 1.4, tall: 1.4 }, ear: { base: [-0.3, 3.6, 3.5], tip: [0, 5.6, 1], wide: 2.4, narrow: 0.5, blend: 1.2 }, snout: { from: [3.3, -1.7], to: [7.6, -2.6], wide: 2.9, narrow: 1.6 }, tail: { bone: 1.5, size: [1.6, 2.6, 3, 2.4, 1], shape: [-0.1, -0.3, 0.1], keeps: 0.65, fluffs: 0.4, wags: false } }),
    coat: { base: "#8b919b", dark: "#454b56", light: "#eef0f2", crease: "#555c67", eye: "#e8b53c", glow: "#ffe49a", rim: "#1b1d22", lid: "#23262c", nose: "#15161a", snout: -0.8, legs: -0.5, paws: -0.8, ears: 0.5, tail: (i) => during(i, 6, 11), onHead: [{ from: [3.2, -2.7, 3.6], to: [1.2, -2.8, 5.4], wide: 2.3, narrow: 1.8, ink: LIGHT, both: true }, muzzle(6, 3, 1.8), { from: [4.8, 2.9, 1.9], to: [4.7, 3, 2.4], wide: 0.7, ink: LIGHT, both: true }, { from: [0.6, 6, 0], to: [4.6, 3.4, 0], wide: 1.8, narrow: 0.5, soft: 0.4 }], onBody: [{ from: [0.05, 4.8, 0], to: [0.95, 5, 0], wide: 2.4, narrow: 2.8, soft: 0.7 }] },
  },
  {
    id: "giraffe", name: "Giraffe", size: 1.9,
    body: hoofed({ steepest: 0.5, stride: "giraffe", spine: 11.2, thigh: 9.4, shin: 6.3, foot: 1.9, fore: { thigh: 11, shin: 7.2 }, thickLegs: 0.78, girth: 0.9, ruff: 0.82, neck: 2.6, neckLeans: 0.95, skull: 4.4, voice: "hummm", mane: { crest: 1 }, tail: { ...TUFTED, bone: 1.25, size: [1.25, 0.8, 0.6, 0.55, 0.6, 1.15, 1.35, 1.2, 0.4], hangs: [1, 1.6, 2.7] }, horns: { base: [-0.6, 4.4, 1.6], tip: [-0.4, 3.3, 0.3], wide: 0.8, narrow: 1.15 }, ear: { base: [-0.1, 2.9, 3.9], tip: [-0.8, 1.3, 3.6], wide: 1.35, narrow: 0.5 }, eye: { wide: 1.5, tall: 1.75 } }),
    coat: {
      ...HOOVES, base: "#f3cd84", dark: "#a8622a", light: "#fbeccb", crease: "#b27a3a", snout: -0.7, horns: 1, nostrils: "#7a4a2a", tail: tuft, extra: "#e2b98a",
      onBody: [patch([0.02, 2.6, 3.4], [0.08, 0.6, 4], 1.35, 1.1), patch([0.3, 3.4, 2.6], [0.36, 2.6, 3.4], 1.3, 1.1), patch([0.32, -0.4, 4.2], [0.4, -0.8, 4.2], 1.15, 1), patch([0.62, 2.4, 3.4], [0.68, 0.9, 4], 1.35, 1.15), patch([0.94, 3, 3], [1, 1.7, 3.6], 1.25, 1.1), patch([0.96, -1, 4], [1, -1.4, 4], 1, 0.8)],
      onHead: [{ from: [6.6, -3.2, -0.6], to: [6.6, -3.2, 0.6], wide: 2.7, ink: LIGHT, soft: 0.2 }],
      onNeck: [patch([0.2, 1.4, 2.4], [0.26, 0.6, 3], 1.15, 1), patch([0.36, -1, 2.8], [0.42, -1.2, 2.8], 0.95, 0.8), patch([0.48, 1.3, 2.2], [0.54, 0.7, 2.6], 1, 0.9), patch([0.66, -0.8, 2.4], [0.7, -0.9, 2.4], 0.8, 0.7), patch([0.76, 1.2, 1.9], [0.8, 0.8, 2.2], 0.8, 0.7)],
    },
  },
  {
    id: "zebra", name: "Zebra", size: 1.5,
    body: hoofed({ steepest: 1.25, thigh: 6.7, shin: 4.4, foot: 1.6, fore: { thigh: 7, shin: 3.7 }, thickLegs: 0.8, paw: 1.25, neck: 1.4, girth: 1.02, ruff: 0.95, mane: { crest: 1.7 }, tail: TUFTED, ear: { tip: [-0.5, 4.6, 1.4], wide: 1.7 } }),
    coat: {
      ...HOOVES, base: "#f7f5f0", dark: "#211e22", light: "#ffffff", crease: "#8b868c", snout: 0.95, nostrils: "#8f8790", ears: 0, tail: tuft, bands: [0.35, 0.8],
      onHead: [{ from: [8, -4.2, -0.6], to: [8, -4.2, 0.6], wide: 2.5 }, ...[-1.7, 0, 1.7].map((side): Mark => ({ from: [1.6, 5.2, side], to: [4.9, 1.6, side * 0.5], wide: 0.5, narrow: 0.3 })), ...[1.4, -0.8, -3].map((up): Mark => ({ from: [-0.6, up, 5.6], to: [2.4, up - 0.8, 4.9], wide: 0.55, narrow: 0.25, both: true }))],
      onBody: [-0.3, -0.12, 0.06, 0.24, 0.42, 0.6, 0.78, 0.96].map((part) => stripe(part, 0.78, -2.6)),
      onNeck: [0.3, 0.48, 0.66].map((part): Mark => ({ from: [part, 3, 0.8], to: [part - 0.06, -2.4, 3], wide: 0.7, narrow: 0.35, both: true })),
    },
  },
  {
    id: "horse", name: "Horse", size: 1.65,
    body: hoofed({ steepest: 1.25, spine: 12.2, neck: 1.5, thigh: 7.3, shin: 4.8, foot: 1.7, fore: { thigh: 7.6, shin: 4.1 }, girth: 1.06, ruff: 1, thickLegs: 0.84, paw: 1.25, mane: { crest: 2.3 }, tail: FLOWING, snout: { to: [8, -4], narrow: 2.5 } }),
    coat: { ...HOOVES, base: "#9a5a32", dark: "#2e1a12", light: "#fbf1e4", crease: "#5f331a", snout: 0.35, nostrils: "#1b0f0a", legs: 0.25, tail: () => 1, onHead: [{ from: [8.4, -4.4, -0.6], to: [8.4, -4.4, 0.6], wide: 2.3, soft: 0.3 }, { from: [4.9, 2.6, 0], to: [7.6, -1.6, 0], wide: 0.95, narrow: 0.7, ink: LIGHT }, { from: [0.4, 5.8, 0], to: [4.3, 4, 0.7], wide: 1.7, narrow: 0.5 }] },
  },
  {
    id: "elephant", name: "Elephant", size: 2,
    body: hoofed({ steepest: 0.4, stride: "elephant",
      limbs: "pillars", spine: 13.4, thigh: 6.3, shin: 4.4, foot: 1.2, fore: { thigh: 6.9, shin: 4.7 }, paw: 2.2, thickLegs: 1.12, girth: 1.36, ruff: 1.25, neck: 1.02, skull: 6.7, cheeks: 1.1, voice: "toot!", tail: { ...TUFTED, bone: 0.85, size: [0.9, 0.7, 0.6, 1.1] }, eye: { wide: 1.3, tall: 1.5, apart: 0.56, down: -0.02 },
      snout: { from: [4.4, -1.6], to: [8.2, -6], wide: 2.7, narrow: 1.9, trunk: { to: [10.6, -9.6], narrow: 1.4 } }, tusks: { base: [4.4, -3.2, 3], tip: [3.6, -2.2, 0.7], wide: 0.95, narrow: 0.4 }, ear: { base: [-0.3, 2.6, 6.2], tip: [-2.6, -5.4, 3.8], wide: 4.7, narrow: 3.4, blend: 0.5 },
    }),
    coat: { ...HOOVES, base: "#9ba4b4", dark: "#e6a9ac", light: "#fdf8ec", crease: "#667083", lid: "#3a404c", nostrils: "#59606e", snout: 0, ears: 0.12, paws: 0, nails: true, tail: () => 0, extra: "#737c8e", onHead: [[6, 2, 1.3], [6, 3, 1], [8.2, -5, 1.5], [9.1, -6.8, 1.3], [10, -8.4, 1.1]].map(([out, up, wide]): Mark => ({ from: [out!, up!, -wide!], to: [out!, up!, wide!], wide: 0.2, ink: EXTRA, soft: 0.1 })) },
  },
  {
    id: "cow", name: "Cow", size: 1.55,
    body: hoofed({ steepest: 0.5, stride: "plod", rests: "lying", spine: 13, thigh: 5.1, shin: 3.3, foot: 1.4, girth: 1.24, ruff: 1.05, neck: 1.08, thickLegs: 0.98, paw: 1.75, skull: 5.7, cheeks: 1, voice: "moo", tail: TUFTED, horns: { base: [-0.4, 4.3, 3], tip: [0.3, 2.3, 1.7], wide: 0.95, narrow: 0.45 }, ear: { base: [-0.1, 2.6, 4.6], tip: [-0.6, -0.5, 4.2], wide: 1.7, narrow: 1.1 }, snout: { from: [3.4, -2], to: [6.2, -3.2], wide: 3.3, narrow: 3.1 } }),
    coat: { ...HOOVES, base: "#faf7f1", dark: "#2b2628", light: "#efdcb8", extra: "#f0b3ae", crease: "#a59c94", nostrils: "#9c5a5a", snout: 0, ears: 1, tail: tuft, onHead: [{ from: [0.6, 5.5, 3.6], to: [3.6, 0.6, 4.6], wide: 2.8, narrow: 2.4 }, { from: [0.6, 5.5, -3.6], to: [3, 2.4, -4.8], wide: 2.6, narrow: 1.8 }, { from: [8, -3.6, -1.4], to: [8, -3.6, 1.4], wide: 2.7, ink: EXTRA }], onBody: [patch([0.1, 3, 2.6], [0.24, 0.4, 4.4], 2.5, 1.9), patch([0.62, 3.4, 2.6], [0.72, 2, 3.8], 2.2, 1.6), patch([0.98, -0.8, 4], [1, -1.4, 4], 1.5, 1.1)] },
  },
  {
    id: "pig", name: "Pig", size: 1.15,
    body: hoofed({ stride: "trip", rests: "sitting", spine: 11.8, thigh: 3.4, shin: 2, foot: 1, girth: 1.26, ruff: 1.25, neck: 1, thickLegs: 0.95, paw: 1.6, skull: 6, cheeks: 1.25, voice: "oink", tail: { bone: 0.85, size: [0.75, 0.65, 0.6, 0.45], shape: [1, 2.9, 6.4], keeps: 0.95, fluffs: 0, curls: true }, ear: { base: [0.6, 4.6, 3.6], tip: [3.6, 0.4, 1.6], wide: 2, narrow: 0.8, folds: true }, snout: { from: [3.6, -1.4], to: [6, -1.7], wide: 2.6, narrow: 2.3 }, eye: { wide: 1.25, tall: 1.5, apart: 0.52 } }),
    coat: { ...HOOVES, base: "#f6b7b4", dark: "#d98287", light: "#fbd6d2", crease: "#c0747a", nostrils: "#8f4650", extra: "#ea9295", snout: 0.45, ears: 0.4, paws: 0.8, onHead: [{ from: [7.6, -1.9, -0.8], to: [7.6, -1.9, 0.8], wide: 2.3, ink: EXTRA }] },
  },
  {
    id: "sheep", name: "Sheep", size: 1.15,
    body: hoofed({ stride: "sheep", rests: "lying", spine: 11.4, thigh: 4.3, shin: 2.7, foot: 1.2, girth: 1.42, ruff: 1.5, neck: 1.02, thickLegs: 0.72, skull: 4.9, voice: "baa", mane: { round: 5, tufts: { count: 8, long: 0.4, wide: 2.2, narrow: 2.2 } }, fleece: { count: 11, long: 0.5, wide: 2.7, narrow: 2.7 }, tail: { bone: 0.3, size: [2, 2.2, 1.9], shape: [-0.3, -0.3, 0], keeps: 1, fluffs: 0 }, ear: { base: [-0.1, 2, 4.1], tip: [-0.3, -1.2, 3.6], wide: 1.5, narrow: 1 }, snout: { from: [3, -1.6], to: [5.8, -2.9], wide: 2.7, narrow: 2.2 }, eye: { wide: 1.4, tall: 1.65 } }),
    coat: {
      ...HOOVES, base: "#f6f1e6", dark: "#4a3f3d", light: "#ffffff", extra: "#ded5c4", crease: "#b9ae9b", eye: "#e2b04a", glow: "#ffe6a6", rim: "#1d1716", lid: "#f3e9dc", nostrils: "#1d1716", snout: 1, ears: 1, legs: 1, mane: 0,
      onHead: [{ from: [1, -0.6, -2], to: [1, -0.6, 2], wide: 6.2, narrow: 6.2 }, ...[-2.6, 0, 2.6].map((side): Mark => ({ from: [1.6, 5.4 - Math.abs(side) * 0.25, side], to: [2.8, 5 - Math.abs(side) * 0.25, side], wide: 1.9, narrow: 1.5, ink: LIGHT }))],
      // Curls.
      onBody: [[0.05, 2.6], [0.24, -0.4], [0.4, 3], [0.58, 0.2], [0.76, 2.8], [0.94, -0.2]].map(([part, up]) => ({ ...patch([part!, up!, 3.6], [part! + 0.07, up! + 0.3, 3.6], 0.85, 0.4), ink: EXTRA })),
    },
  },
  {
    id: "panda", name: "Panda", size: 1.4,
    body: bodyWith(CAT, { stride: "bear", spine: 11.6, girth: 1.34, ruff: 1.3, thigh: 3.3, shin: 3.2, thickLegs: 1.35, paw: 2.2, skull: 6.6, cheeks: 1.6, voice: "mm?", eye: { wide: 1.25, tall: 1.4, slit: false, apart: 0.5, down: 0.12 }, ear: { base: [-0.6, 4.4, 4.5], tip: [0, 1.5, 0.6], wide: 2.3, narrow: 2.1, blend: 0.6 }, snout: { from: [4, -2], to: [5, -2.3], wide: 2.7, narrow: 2.3 }, tail: { bone: 0.18, size: [1.9, 2, 1.8], shape: [-0.2, 0, 0], keeps: 1, fluffs: 0 } }),
    coat: { base: "#fbf8f1", dark: "#211e21", light: "#ffffff", crease: "#a8a099", eye: "#3b2417", glow: "#94694a", rim: "#0d0b0c", lid: "#f4efe6", nose: "#191617", snout: -0.6, ears: 1, legs: 1, paws: 1, arms: 1, onHead: [{ from: [4.9, 0.4, 2.7], to: [3.9, -1.8, 4], wide: 2.2, narrow: 1.7, both: true }], onBody: [{ from: [0.9, 5, 0], to: [0.92, -4, 0], wide: 2.7, ink: DARK }, { from: [0.88, 3.6, 3.6], to: [0.9, -3, 4.2], wide: 2.6, both: true }] },
  },
  {
    id: "raccoon", name: "Raccoon", size: 0.95,
    body: bodyWith(CAT, { stride: "shuffle", girth: 1.14, ruff: 1.15, thigh: 3.2, shin: 3.1, cheeks: 1.55, skull: 5.8, voice: "chrr", eye: { wide: 1.4, tall: 1.55, slit: false, apart: 0.48 }, ear: { base: [-0.3, 3.8, 3.8], tip: [0, 3.2, 1], wide: 2.1, narrow: 1.2, blend: 1 }, snout: { from: [3.7, -1.8], to: [6, -2.4], wide: 2.6, narrow: 1.7 }, tail: { bone: 1.5, size: [1.6, 2.7, 2.9, 2.5, 1.4], shape: [0.3, 0.1, 0.5], keeps: 0.5, fluffs: 0.4 } }),
    coat: { base: "#8f8d8c", dark: "#2a272a", light: "#f3f1ec", crease: "#5a5756", eye: "#3a2618", glow: "#80593f", rim: "#0e0c0d", lid: "#d8d4cd", nose: "#161415", snout: -1, legs: 0.5, paws: 1, ears: 0.6, tail: (i) => (i % 4 > 1 ? 1 : 0), onHead: [{ from: [4.6, 2.9, 2], to: [2.6, 1.6, 5.2], wide: 1.5, ink: LIGHT, both: true }, { from: [3.4, -3.3, 3.2], to: [1.2, -3, 5.2], wide: 1.8, ink: LIGHT, both: true }, { from: [5.2, -0.2, 2], to: [2.4, -1.6, 5.6], wide: 1.9, narrow: 1.7, both: true }, { from: [5.6, 4, 0], to: [5.9, -0.4, 0], wide: 0.7, narrow: 0.5 }] },
  },
  {
    id: "rat", name: "Rat", size: 0.7,
    body: bodyWith(CAT, { stride: "scurry", spine: 8.8, thigh: 2.2, shin: 2.1, foot: 1.1, paw: 1.15, thickLegs: 0.68, girth: 0.82, ruff: 0.8, neck: 0.8, skull: 4.5, cheeks: 0.85, voice: "squeak", eye: { wide: 1.2, tall: 1.4, slit: false, apart: 0.6, down: -0.1 }, ear: { base: [-0.3, 3.1, 3.1], tip: [-0.6, 2.2, 1.2], wide: 2.2, narrow: 2, blend: 0.5 }, snout: { from: [2.4, -1.4], to: [6, -2.2], wide: 2.3, narrow: 0.95 }, tail: { bone: 1.6, size: [0.85, 0.65, 0.5, 0.35], fluffs: 0 } }),
    coat: { base: "#9a939b", dark: "#eba9ac", light: "#e4dfe0", crease: "#625c65", eye: "#1c1518", glow: "#5b4650", rim: "#100b0d", lid: "#2a2328", nose: "#e58d96", snout: -0.3, ears: 0.85, paws: 1, tail: () => 1 },
  },
  {
    // A barrel with a brick for a head. Eyes, ears and nose sit high up: the rest of it is under water.
    id: "capybara", name: "Capybara", size: 1.3,
    body: bodyWith(CAT, { stride: "plod", spine: 12.6, girth: 1.32, ruff: 1.25, thigh: 3.2, shin: 3, foot: 1.4, thickLegs: 0.92, paw: 1.65, skull: 5.5, cheeks: 0.95, voice: "wheek", eye: { wide: 1.2, tall: 1.3, slit: false, apart: 0.8, down: -0.2 }, ear: { base: [-1.5, 3.9, 3], tip: [-0.7, 1.7, 0.8], wide: 1.5, narrow: 1.15, blend: 0.6 }, snout: { from: [3, -1.3], to: [7.4, -2.5], wide: 3.5, narrow: 3.3 }, tail: { bone: 0.12, size: [1.7, 1.7, 1.5], shape: [-0.4, -0.4, 0], keeps: 1, fluffs: 0 } }),
    coat: { base: "#a8733f", dark: "#5a3a24", light: "#cfa06a", crease: "#74491f", eye: "#2a1810", glow: "#7d543a", rim: "#160c07", lid: LID, nose: "#2a1a13", nostrils: "#2a1a13", snout: 0.22, ears: 0.55, legs: 0.2, paws: 0.7, onHead: [{ from: [9.4, -2.6, -1.3], to: [9.4, -2.6, 1.3], wide: 2.6, soft: 0.6 }], onBody: [{ from: [0.05, -4.4, 0], to: [0.95, -4.4, 0], wide: 2.6, ink: LIGHT, soft: 0.8 }] },
  },
  {
    id: "koala", name: "Koala", size: 0.95,
    body: bodyWith(CAT, { stride: "bear", spine: 9.6, girth: 1.24, ruff: 1.2, thigh: 3.1, shin: 3, thickLegs: 1.14, paw: 1.95, skull: 6.5, cheeks: 1.4, voice: "grrk", eye: { wide: 1.15, tall: 1.3, slit: false, apart: 0.56, down: 0.02 }, ear: { base: [-0.5, 2.7, 5.3], tip: [-0.2, 2, 2.5], wide: 3.2, narrow: 3, blend: 0.6 }, snout: { from: [4, -1.8], to: [4.9, -2.1], wide: 2.7, narrow: 2.4 }, tail: { bone: 0.1, size: [1.7, 1.7, 1.5], shape: [-0.3, 0, 0], keeps: 1, fluffs: 0 } }),
    // Its nose is most of its face.
    coat: { base: "#9aa0a8", dark: "#2b282c", light: "#f4f1ec", crease: "#666c76", eye: "#4a2d1c", glow: "#9c6b48", rim: "#120e0d", lid: "#d9d6d2", nose: "#1f1b1e", snout: -0.35, ears: -0.45, paws: 0.35, onHead: [{ from: [6.4, 0.9, 0], to: [7.3, -2.1, 0], wide: 1.25, narrow: 1.65, soft: 0.1 }, { from: [4.6, -4.6, -1.4], to: [4.6, -4.6, 1.4], wide: 1.9, ink: LIGHT, soft: 0.4 }], onBody: [BIB] },
  },
];
