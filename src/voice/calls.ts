/**
 * What the animals call, for the throat (throat.ts). Most of the numbers were found by trying: they were changed a little at
 * a time, as long as the Mac's sound recogniser (SoundAnalysis) became surer that it hears that animal. For the others it has
 * no name, and they were made by ear from how such a call is known to go.
 */
import type { Call, Curve } from "./throat";

/** It begins softly, is loudest at a part of it, and dies away. */
const swells = (loudest: number, end = 0): Curve => [[0, 0], [loudest * 0.5, 0.7], [loudest, 1], [loudest + (1 - loudest) * 0.6, 0.65], [1, end]];
const HIT: Curve = [[0, 0.2], [0.08, 1], [0.45, 0.6], [1, 0]];

/** Only the breath is heard. */
const puffs = (low: number, high: number): Call["mouth"] => [{ at: low, wide: low, loud: 1 }, { at: high, wide: high, loud: 0.5 }];

export const CALLS = {
  meow: {
    lasts: 0.73, pitch: [[0, 410], [0.25, 450], [0.5, 380], [1, 444]], loud: [[0, 0], [0.12, 0.4], [0.35, 0.89], [0.7, 0.71], [1, 0]], bright: 2985, uneven: 0.26, breath: 0.013,
    mouth: [{ at: [[0, 550], [0.35, 1650], [0.65, 1400], [1, 585]], wide: 202, loud: 1 }, { at: [[0, 1543], [0.3, 3112], [0.7, 1700], [1, 880]], wide: 277, loud: 0.8 }, { at: 3700, wide: 500, loud: 0.3 }],
  },
  trill: {
    lasts: 0.43, pitch: [[0, 375], [1, 467]], loud: [[0, 0], [0.3, 1], [0.6, 0.98], [0.84, 0.43], [1, 0]], bright: 2058, uneven: 0.5, breath: 0.34, rough: { hz: 26.3, deep: 0.84 },
    mouth: [{ at: 579, wide: 185, loud: 1 }, { at: 2228, wide: 446, loud: 0.92 }],
  },
  purr: {
    lasts: 3.35, pitch: 35.3, loud: [[0, 0], [0.15, 0.76], [0.46, 0.93], [0.52, 0.39], [0.6, 0.9], [0.85, 1], [1, 0]], bright: 914, uneven: 0.47, breath: 0.22, rough: { hz: 31.9, deep: 0.95 },
    mouth: [{ at: 237, wide: 176, loud: 1 }, { at: 402, wide: 331, loud: 0.32 }, { at: 1727, wide: 854, loud: 0.22 }],
  },
  hiss: {
    lasts: 1.16, pitch: 368, loud: [[0, 0], [0.12, 0.78], [0.6, 0.72], [1, 0]], bright: 2936, uneven: 0.5, breath: 1,
    mouth: [{ at: 5445, wide: 2851, loud: 0.64 }, { at: 6166, wide: 3720, loud: 0.51 }],
  },
  chatter: { lasts: 0.75, pitch: 780, loud: swells(0.4), bright: 2600, uneven: 0.12, breath: 0.12, rough: { hz: 8, deep: 1 }, mouth: [{ at: 1100, wide: 260, loud: 1 }, { at: 2700, wide: 500, loud: 0.7 }] },

  bark: {
    lasts: 0.19, pitch: [[0, 305], [0.25, 581], [1, 341]], loud: [[0, 0.2], [0.08, 0.5], [0.45, 0.48], [1, 0]], bright: 3011, uneven: 0.2, breath: 0.57, rough: { hz: 80.3, deep: 0.45 },
    mouth: [{ at: [[0, 366], [0.3, 1251], [1, 460]], wide: 220, loud: 0.76 }, { at: [[0, 1100], [0.3, 1270], [1, 850]], wide: 419, loud: 0.8 }, { at: 3330, wide: 600, loud: 0.41 }],
  },
  yip: {
    lasts: 0.13, pitch: [[0, 851], [0.35, 1020], [1, 545]], loud: [[0, 0.17], [0.08, 0.88], [0.45, 0.86], [1, 0]], bright: 4279, uneven: 0.21, breath: 0.34,
    mouth: [{ at: 1197, wide: 350, loud: 1 }, { at: 2819, wide: 509, loud: 0.53 }],
  },
  howl: {
    lasts: 1.95, pitch: [[0, 180], [0.15, 720], [0.55, 666], [0.8, 529], [1, 428]], loud: [[0, 0], [0.2, 1], [0.65, 0.87], [1, 0]], bright: 2640, uneven: 0, breath: 0, shakes: { hz: 6.66, by: [[0, 0], [0.5, 0.022], [1, 0.037]] }, rough: { hz: 66.3, deep: 0.31 },
    mouth: [{ at: [[0, 825], [0.4, 1038], [1, 341]], wide: 178, loud: 0.98 }, { at: 2063, wide: 438, loud: 0.92 }, { at: 1788, wide: 641, loud: 0.29 }],
  },

  roar: {
    lasts: 1.41, pitch: [[0, 75], [0.3, 183], [0.6, 224], [1, 76.1]], loud: [[0, 0], [0.2, 0.85], [0.4, 1], [0.7, 1], [1, 0]], bright: 1517, uneven: 0.39, breath: [[0, 0.65], [0.4, 0.087], [1, 0.3]], rough: { hz: 36.4, deep: [[0, 0.49], [0.4, 0.71], [1, 0.53]] },
    mouth: [{ at: [[0, 182], [0.35, 565], [1, 185]], wide: 120, loud: 0.32 }, { at: [[0, 496], [0.35, 1383], [1, 828]], wide: 145, loud: 0.24 }],
  },
  growl: {
    lasts: 1.08, pitch: [[0, 145], [0.5, 144], [1, 135]], loud: [[0, 0], [0.2, 0.73], [0.4, 0.56], [0.76, 1], [1, 0]], bright: 1100, uneven: 0.21, breath: 0.38, rough: { hz: 27.5, deep: 0.74 },
    mouth: [{ at: 308, wide: 146, loud: 1 }, { at: 750, wide: 169, loud: 0.43 }, { at: 2469, wide: 437, loud: 0.17 }],
  },
  chuff: { lasts: 0.5, pitch: 90, loud: swells(0.35), bright: 700, uneven: 0.12, breath: 0.88, rough: { hz: 13, deep: 1 }, mouth: puffs(420, 1300) },

  neigh: {
    lasts: 1.03, pitch: [[0, 760], [0.18, 1533], [0.55, 1058], [1, 258]], loud: [[0, 0], [0.12, 0.93], [0.5, 1], [0.85, 0.051], [1, 0]], bright: 4685, uneven: 0, breath: [[0, 0], [0.6, 0], [1, 0.7]], shakes: { hz: 11.3, by: [[0, 0.01], [0.3, 0.07], [0.8, 0.1], [1, 0.083]] }, rough: { hz: 12.7, deep: [[0, 0.003], [0.35, 0.074], [1, 0.92]] },
    mouth: [{ at: 628, wide: 210, loud: 0.72 }, { at: 2774, wide: 412, loud: 0.66 }, { at: 2882, wide: 1155, loud: 0.3 }],
  },
  snort: { lasts: 0.6, pitch: 70, loud: [[0, 0], [0.1, 1], [0.5, 0.6], [1, 0]], bright: 500, uneven: 0.12, breath: 0.95, rough: { hz: 23, deep: [[0, 0.3], [0.4, 0.95], [1, 0.95]] }, mouth: puffs(500, 1600) },
  hum: { lasts: 1.3, pitch: [[0, 120], [0.4, 163], [1, 179]], loud: swells(0.4), bright: 521, uneven: 0.036, breath: 0.2, shakes: { hz: 4.4, by: 0.018 }, mouth: [{ at: 234, wide: 146, loud: 0.86 }, { at: 1023, wide: 254, loud: 0.44 }] },

  trumpet: {
    lasts: 1.2, pitch: [[0, 315], [0.15, 801], [0.6, 741], [1, 472]], loud: [[0, 0], [0.1, 0.79], [0.6, 0.91], [1, 0]], bright: 4253, uneven: 0.15, breath: 0.06, rough: { hz: 31.6, deep: 0.34 }, shakes: { hz: 8.4, by: 0.026 },
    mouth: [{ at: 958, wide: 578, loud: 1 }, { at: 1909, wide: 743, loud: 0.9 }],
  },
  moo: {
    lasts: 1.14, pitch: [[0, 110], [0.35, 155], [0.7, 170], [1, 113]], loud: [[0, 0], [0.2, 0.65], [0.45, 1], [0.8, 0.8], [1, 0]], bright: 1673, uneven: 0.007, breath: 0,
    mouth: [{ at: [[0, 211], [0.35, 320], [0.75, 523], [1, 330]], wide: 114, loud: 1 }, { at: [[0, 649], [0.4, 1032], [1, 829]], wide: 185, loud: 0.5 }, { at: 1923, wide: 400, loud: 0.16 }],
  },
  oink: {
    lasts: 0.28, pitch: [[0, 73], [0.5, 90], [1, 57]], loud: [[0, 0.31], [0.08, 1], [0.45, 0], [1, 0]], bright: 1966, uneven: 0, breath: 0.42, rough: { hz: 38.2, deep: 0.89 },
    mouth: [{ at: [[0, 574], [1, 794]], wide: 241, loud: 1 }, { at: 2237, wide: 274, loud: 0.79 }],
  },
  squeal: { lasts: 0.6, pitch: [[0, 727], [0.4, 750], [0.8, 1350], [1, 823]], loud: swells(0.5), bright: 4377, uneven: 0.35, breath: 0.05, rough: { hz: 91, deep: 0.5 }, mouth: [{ at: 2063, wide: 339, loud: 0.4 }, { at: 2705, wide: 434, loud: 0.33 }] },
  bleat: {
    lasts: 0.88, pitch: [[0, 235], [0.2, 275], [1, 273]], loud: [[0, 0], [0.12, 1], [0.7, 0.8], [1, 0]], bright: 3048, uneven: 0.41, breath: 0.12, shakes: { hz: 10.4, by: 0.062 }, rough: { hz: 8.76, deep: 0.55 },
    mouth: [{ at: [[0, 450], [0.2, 850], [1, 780]], wide: 180, loud: 1 }, { at: 2339, wide: 246, loud: 0.8 }, { at: 3112, wide: 450, loud: 0.4 }],
  },

  whistle: {
    lasts: 0.3, pitch: [[0, 1050], [0.45, 1500], [1, 2350]], loud: [[0, 0], [0.15, 0.7], [0.7, 1], [1, 0]], bright: 3600, uneven: 0.04, breath: 0.1,
    mouth: [{ at: [[0, 1200], [1, 2400]], wide: 420, loud: 1 }, { at: 3600, wide: 700, loud: 0.3 }],
  },
  /** In and out like somebody who snores, and far too deep for something that small. */
  bellow: {
    lasts: 1.25, pitch: [[0, 78], [0.3, 62], [0.55, 96], [1, 58]], loud: [[0, 0], [0.12, 0.8], [0.38, 0.9], [0.5, 0.12], [0.62, 1], [1, 0]], bright: 1250, uneven: 0.2, breath: [[0, 0.75], [0.45, 0.7], [0.6, 0.25], [1, 0.4]], rough: { hz: 21, deep: 0.85 },
    mouth: [{ at: [[0, 520], [0.45, 640], [0.6, 340], [1, 260]], wide: 190, loud: 1 }, { at: 1180, wide: 320, loud: 0.45 }],
  },

  chitter: {
    lasts: 0.55, pitch: [[0, 443], [0.5, 942], [1, 369]], loud: [[0, 0], [0.2, 0.69], [0.4, 0.99], [0.76, 0.81], [1, 0]], bright: 3533, uneven: 0.36, breath: 0, rough: { hz: 27.4, deep: 1 },
    mouth: [{ at: 691, wide: 300, loud: 0.99 }, { at: 2881, wide: 479, loud: 1 }],
  },
  squeak: {
    lasts: 0.13, pitch: [[0, 2372], [0.4, 2174], [1, 2954]], loud: [[0, 0.13], [0.08, 1], [0.45, 0], [1, 0]], bright: 5230, uneven: 0.053, breath: 0.075,
    mouth: [{ at: 4384, wide: 1744, loud: 0.77 }],
  },
  sniff: { lasts: 0.13, pitch: 200, loud: swells(0.6), bright: 800, uneven: 0.12, breath: 1, mouth: puffs(1700, 3400) },
  sneeze: {
    lasts: 0.19, pitch: [[0, 693], [1, 269]], loud: [[0, 0], [0.15, 1], [1, 0]], bright: 1150, uneven: 0.17, breath: [[0, 0.12], [0.2, 1], [1, 0.76]],
    mouth: [{ at: 1062, wide: 900, loud: 1 }, { at: 4910, wide: 2507, loud: 0.71 }],
  },
  crunch: { lasts: 0.09, pitch: 90, loud: HIT, bright: 600, uneven: 0.12, breath: 0.96, rough: { hz: 90, deep: 0.7 }, mouth: puffs(900, 2400) },
} as const satisfies Record<string, Call>;

export type CallName = keyof typeof CALLS;

/** How often it is called in one go, and seconds from one to the next. Whatever is not here is called once. */
export const IN_A_ROW: Partial<Record<CallName, { readonly times: number; readonly apart: number }>> = {
  bark: { times: 2, apart: 0.34 },
  yip: { times: 2, apart: 0.24 },
  whistle: { times: 2, apart: 0.42 },
  oink: { times: 2, apart: 0.36 },
  squeak: { times: 3, apart: 0.14 },
  sniff: { times: 3, apart: 0.22 },
  crunch: { times: 3, apart: 0.27 },
};
