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
  /** What the pets' windows cover of each screen. Everything is told from the corner of the first one. */
  readonly screens: readonly Box[];
  /** The one of them where the pets stay when there is no Dock. The first one, unless told. */
  readonly stay?: Box;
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

interface Edge {
  readonly from: number;
  readonly to: number;
  readonly top: number;
}

/** Screens that are put side by side by hand are off by a point now and then. */
const NEARLY = 1;

/** What goes on at the same height on the next screen is one edge, and a pet walks right over to that screen. */
function joined(edges: readonly Edge[]): readonly Edge[] {
  return edges.toSorted((one, other) => one.from - other.from).reduce<Edge[]>((all, edge) => {
    const i = all.findIndex(({ to, top }) => Math.abs(top - edge.top) <= NEARLY && Math.abs(edge.from - to) <= NEARLY);
    if (i < 0) return [...all, edge];
    return all.with(i, { ...all[i]!, to: edge.to });
  }, []);
}

/** What is left of a line across the screen when windows in front of it hide parts of it. */
function uncovered({ from, to, top }: Edge, inFront: readonly Box[]): Edge[] {
  let open: Span[] = [[from, to]];
  for (const box of inFront) {
    if (top < box.y || top >= box.y + box.height) continue;
    open = open.flatMap(([a, b]): Span[] => [[a, Math.min(b, box.x)], [Math.max(a, box.x + box.width), b]]);
  }
  return open.filter(([a, b]) => b - a >= LEAST_WIDTH).map(([a, b]) => ({ from: a, to: b, top }));
}

/** What floats over this much of a screen is a see-through layer that some app draws on, not a window that hides what is behind it. */
const LAYER_COVERS = 0.8;

const isLayer = ({ floats, width, height }: SeenWindow, screens: readonly Box[]): boolean => floats === true && screens.some((area) => width * height > LAYER_COVERS * area.width * area.height);

const isBottomOf = ({ x, y, height }: Box, { from, to, top }: Edge): boolean => x >= from - NEARLY && x < to && Math.abs(y + height - top) <= NEARLY;

/** The bottom of every screen. The first one is where they stay. */
function grounds(screens: readonly Box[], stay: Box): PetSurface[] {
  const edges = joined(screens.map(({ x, y, width, height }) => ({ from: x, to: x + width, top: y + height })));
  return edges
    .map((edge) => ({ id: isBottomOf(screens[0]!, edge) ? "screen" : `screen:${edge.from}:${edge.top}`, ...edge }))
    .toSorted((one, other) => Number(isBottomOf(stay, other)) - Number(isBottomOf(stay, one)));
}

/** Everything a pet can stand on, as it is seen: what another window hides is not there. */
export function surfacesOf({ screens, stay = screens[0]!, dock, windows, size }: Desk): PetSurface[] {
  const seen = windows.filter((window) => !isLayer(window, screens));
  const room = HEAD_ROOM * POINTS_PER_CM[size];
  const topOf = (id: string, box: Box, inFront: readonly Box[]): PetSurface[] => {
    const on = screens.filter(({ y, height }) => box.y >= y + room && box.y <= y + height);
    const edges = joined(on.map(({ x, width }) => ({ from: Math.max(box.x, x), to: Math.min(box.x + box.width, x + width), top: box.y })).filter(({ from, to }) => to > from));
    return edges.flatMap((edge) => uncovered(edge, inFront)).map((edge, i) => ({ id: i ? `${id}:${i}` : id, ...edge }));
  };
  const all = [
    ...grounds(screens, stay),
    // At the side of the screen it is a wall, not a floor.
    ...(dock && dock.width > dock.height ? topOf("dock", dock, []).map((edge) => ({ ...edge, isHome: true })) : []),
    ...seen.flatMap((window, i) => topOf(`window:${window.id}`, window, seen.slice(0, i))),
  ];
  const { x, y } = screens[0]!;
  return all.map((surface) => ({ ...surface, from: surface.from - x, to: surface.to - x, top: surface.top - y }));
}
