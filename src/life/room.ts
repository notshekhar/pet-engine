/** From the page in points, as the app tells it, to the pets' room in cm, and back. */
import { FLOOR_TILT, SIDE_TILT, type View, cameraAt } from "../draw/camera";
import { cutByPens } from "../engine/pens";
import type { Screen } from "../engine/screens";
import type { Surface, World } from "../engine/surfaces";

export const PET_SIZES = ["small", "medium", "large"] as const;
export type PetSize = (typeof PET_SIZES)[number];

/** How many points a cm is. A pet of medium size is about 50 points tall. */
export const POINTS_PER_CM: Record<PetSize, number> = { small: 1.3, medium: 1.7, large: 2.4 };

/** Something to stand on. All of it is in points from the page's top left. */
export interface PetSurface {
  /** The app's own name for it. While it stays the same, a pet moves along with what it stands on. */
  readonly id: string;
  readonly from: number;
  readonly to: number;
  readonly top: number;
  /** Where the pets live while it is there. */
  readonly isHome?: boolean;
  /** It is the floor of a box with walls this high and an open top. Whoever is put in it stays in it. */
  readonly walls?: number;
}

/** One of the computer's screens, in points from the page's top left. */
export interface PetScreen {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PetRoom {
  readonly width: number;
  readonly height: number;
  /** Where it begins, when that is not the page's top left: other screens can lie to the left of the page's own, and over it. */
  readonly left?: number;
  readonly top?: number;
  /** What it is made of, when that is more than the page: the page's own screen comes first. */
  readonly screens?: readonly PetScreen[];
  /** The first one is where they stay when there is no home: the ground. */
  readonly surfaces: readonly PetSurface[];
}

/** Its toes are a little in front of the line it walks on, so the line is drawn this many points under them. */
export const TOES = 3;

export interface Place {
  readonly world: World;
  readonly view: View;
}

/** Between two screens there can be a menu bar or a taskbar, which no window lies over: this many points are no gap. */
const BAR = 100;

/** As high as the one over it begins, if there is one. */
function upToNext({ x, y, width }: PetScreen, screens: readonly PetScreen[]): number {
  const bottoms = screens.filter((one) => one.x < x + width && one.x + one.width > x).map((one) => one.y + one.height);
  const over = bottoms.filter((bottom) => bottom <= y && bottom > y - BAR);
  return over.length ? Math.max(...over) : y;
}

/** `follows`: they run after the pointer, and the whole screen is their floor. Otherwise they walk on the edges of things. */
export function placeOf(room: PetRoom, { size, follows }: { readonly size: PetSize; readonly follows: boolean }): Place {
  const scale = POINTS_PER_CM[size];
  const [left, bottom] = [(room.left ?? 0) / scale, (room.top ?? 0) + room.height];
  const right = left + room.width / scale;
  if (follows) {
    const camera = cameraAt(0, 0, FLOOR_TILT);
    const floor = { id: "floor", from: left, to: right, y: 0 };
    return { world: { left, right, top: Infinity, depth: room.height / scale / camera.sin, surfaces: [floor] }, view: { left: 0, floor: 0, scale, camera } };
  }
  const camera = cameraAt(0, 0, SIDE_TILT);
  const heightOf = (y: number): number => (bottom - y) / scale / camera.cos;
  const inCm = ({ top, from, to, walls, ...kept }: PetSurface): Surface => ({ ...kept, from: from / scale, to: to / scale, y: heightOf(top), ...(walls && { walls: walls / scale / camera.cos }) });
  const surfaces = cutByPens(room.surfaces.map(inCm));
  const { screens = [] } = room;
  const screenInCm = (screen: PetScreen): Screen => ({ left: screen.x / scale, right: (screen.x + screen.width) / scale, bottom: heightOf(screen.y + screen.height), top: heightOf(upToNext(screen, screens)) });
  const world: World = { left, right, top: heightOf(room.top ?? 0), depth: 0, surfaces, ...(screens.length > 1 && { screens: screens.map(screenInCm) }) };
  return { world, view: { left: 0, floor: bottom - TOES, scale, camera } };
}

export interface Spot {
  readonly x: number;
  /** How high, if it is over the line the pet walks on. */
  readonly y: number;
  /** How near to us, if it is on the floor. */
  readonly z: number;
}

/** A point of the page, in cm. */
export function spotAt({ left, floor, scale, camera }: View, x: number, y: number): Spot {
  const down = (y - floor) / scale;
  return { x: (x - left) / scale + camera.x, y: -down / camera.cos, z: down / camera.sin };
}
