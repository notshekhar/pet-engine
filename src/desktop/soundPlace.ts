/** Where on the screen a sound comes from: the window of the app that plays it, and in it the side it is louder on. */
import type { Box } from "./surfaces";

export interface PlayingWindow extends Box {
  /** Its app's process id, where that is known. */
  readonly app?: number;
}

/** Without a window it comes from up there, as far down from the top as this part of the screen. */
const UP_THERE = 0.35;

const isOn = (area: Box, { x, y, width, height }: Box): boolean => x < area.x + area.width && x + width > area.x && y < area.y + area.height && y + height > area.y;

/** `windows`: front to back. `side`: -1 is left, 1 is right. The place is counted from the corner of the first screen, where it comes from if nobody knows better. */
export function soundPlace(screens: readonly Box[], windows: readonly PlayingWindow[], players: readonly number[], side: number): { readonly x: number; readonly y: number } {
  const own = screens[0]!;
  const from = windows.find((window) => window.app !== undefined && players.includes(window.app) && screens.some((area) => isOn(area, window)));
  const area = (from && screens.find((one) => isOn(one, from))) ?? own;
  const box = from ?? { ...own, height: own.height * UP_THERE * 2 };
  const [x, y] = [box.x + (box.width * (1 + side)) / 2, box.y + box.height / 2];
  return { x: Math.min(Math.max(x, area.x), area.x + area.width) - own.x, y: Math.min(Math.max(y, area.y), area.y + area.height) - own.y };
}
