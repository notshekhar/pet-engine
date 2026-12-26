/** From the page in points, as the app tells it, to the pets' room in cm, and back. */
import { FLOOR_TILT, SIDE_TILT, type View, cameraAt } from "../draw/camera";
import { cutByPens } from "../engine/pens";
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

export interface PetRoom {
  readonly width: number;
  readonly height: number;
  /** The first one is where they stay when there is no home: the ground. */
  readonly surfaces: readonly PetSurface[];
}

/** Its toes are a little in front of the line it walks on, so the line is drawn this many points under them. */
export const TOES = 3;

export interface Place {
  readonly world: World;
  readonly view: View;
}

/** `follows`: they run after the pointer, and the whole screen is their floor. Otherwise they walk on the edges of things. */
export function placeOf(room: PetRoom, { size, follows }: { readonly size: PetSize; readonly follows: boolean }): Place {
  const scale = POINTS_PER_CM[size];
  const right = room.width / scale;
  if (follows) {
    const camera = cameraAt(0, 0, FLOOR_TILT);
    const floor = { id: "floor", from: 0, to: right, y: 0 };
    return { world: { left: 0, right, top: Infinity, depth: room.height / scale / camera.sin, surfaces: [floor] }, view: { left: 0, floor: 0, scale, camera } };
  }
  const camera = cameraAt(0, 0, SIDE_TILT);
  const heightOf = (y: number): number => (room.height - y) / scale / camera.cos;
  const inCm = ({ top, from, to, walls, ...kept }: PetSurface): Surface => ({ ...kept, from: from / scale, to: to / scale, y: heightOf(top), ...(walls && { walls: walls / scale / camera.cos }) });
  const surfaces = cutByPens(room.surfaces.map(inCm));
  return { world: { left: 0, right, top: heightOf(0), depth: 0, surfaces }, view: { left: 0, floor: room.height - TOES, scale, camera } };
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
