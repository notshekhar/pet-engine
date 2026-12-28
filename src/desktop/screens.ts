/** The computer's screens, as the pets live on them. All of it is in points, as Electron counts them. */
import type { PetRoom, PetScreen } from "../life/room";
import type { Box } from "./surfaces";

/** As much of Electron's `Display` as this needs. */
export interface Display {
  readonly id: number;
  readonly bounds: Box;
  readonly workArea: Box;
}

export interface Area extends Box {
  readonly id: number;
}

const isMac = process.platform === "darwin";

/** What the pets have of a screen. The menu bar is not part of it. On a Mac what is beside and under the Dock is; a taskbar is as wide as the screen. */
export function areaOf({ id, bounds, workArea }: Display, hasDock = isMac): Area {
  if (!hasDock) return { id, x: workArea.x, y: workArea.y, width: workArea.width, height: workArea.height };
  return { id, x: bounds.x, y: workArea.y, width: bounds.width, height: bounds.y + bounds.height - workArea.y };
}

export const isAt = ({ x, y, width, height }: Box, at: { readonly x: number; readonly y: number }): boolean => at.x >= x && at.x < x + width && at.y >= y && at.y < y + height;

/** All of them as one room, counted from the corner of the first: that is where the page is. */
export function roomOn(areas: readonly Area[]): Omit<PetRoom, "surfaces"> {
  const { x, y } = areas[0]!;
  const screens = areas.map((area): PetScreen => ({ id: area.id, x: area.x - x, y: area.y - y, width: area.width, height: area.height }));
  const [left, top] = [Math.min(...screens.map((one) => one.x)), Math.min(...screens.map((one) => one.y))];
  const [right, bottom] = [Math.max(...screens.map((one) => one.x + one.width)), Math.max(...screens.map((one) => one.y + one.height))];
  return { left, top, width: right - left, height: bottom - top, screens };
}
