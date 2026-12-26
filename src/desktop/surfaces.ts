/** What there is on the desktop for a pet to stand on: the bottom of the screen, the Dock, and the tops of windows. */
import { POINTS_PER_CM, type PetSize, type PetSurface } from "../life/room";

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SeenWindow extends Box {
  readonly id: number;
  /** It stays in front of ordinary windows, as a popped-out video does. */
  readonly floats?: boolean;
}

export interface Desk {
  /** The part of the screen the pet's window covers. The boxes below are on the same screen. */
  readonly area: Box;
  readonly dock: Box | null;
  /** Front to back. */
  readonly windows: readonly SeenWindow[];
  /** How big the pets are. */
  readonly size: PetSize;
}

/** A pet has to fit between a surface and the top of the screen when it stands up on its hind legs, ears and all: in cm. */
const HEAD_ROOM = 46;
/** And to have room to turn round on it, in points. */
const LEAST_WIDTH = 130;

type Span = readonly [from: number, to: number];

/** What is left of a line across the screen when windows in front of it hide parts of it. */
function uncovered([from, to]: Span, y: number, inFront: readonly Box[]): Span[] {
  let open: Span[] = [[from, to]];
  for (const box of inFront) {
    if (y < box.y || y >= box.y + box.height) continue;
    open = open.flatMap(([a, b]): Span[] => [[a, Math.min(b, box.x)], [Math.max(a, box.x + box.width), b]]);
  }
  return open.filter(([a, b]) => b - a >= LEAST_WIDTH);
}

/** What floats over this much of the screen is a see-through layer that some app draws on, not a window that hides what is behind it. */
const LAYER_COVERS = 0.8;

const isLayer = ({ floats, width, height }: SeenWindow, area: Box): boolean => floats === true && width * height > LAYER_COVERS * area.width * area.height;

/** Everything a pet can stand on, as it is seen: what another window hides is not there. */
export function surfacesOf({ area, dock, windows, size }: Desk): PetSurface[] {
  const seen = windows.filter((window) => !isLayer(window, area));
  const highest = area.y + HEAD_ROOM * POINTS_PER_CM[size];
  const [right, bottom] = [area.x + area.width, area.y + area.height];
  const topOf = (id: string, box: Box, inFront: readonly Box[]): PetSurface[] => {
    if (box.y < highest || box.y > bottom) return [];
    const edge: Span = [Math.max(box.x, area.x), Math.min(box.x + box.width, right)];
    return uncovered(edge, box.y, inFront).map(([from, to], i) => ({ id: i ? `${id}:${i}` : id, from: from - area.x, to: to - area.x, top: box.y - area.y }));
  };
  return [
    { id: "screen", from: 0, to: area.width, top: area.height },
    // At the side of the screen it is a wall, not a floor.
    ...(dock && dock.width > dock.height ? topOf("dock", dock, []).map((edge) => ({ ...edge, isHome: true })) : []),
    ...seen.flatMap((window, i) => topOf(`window:${window.id}`, window, seen.slice(0, i))),
  ];
}
