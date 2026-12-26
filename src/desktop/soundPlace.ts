/** Where on the screen a sound comes from: the window of the app that plays it, and in it the side it is louder on. */
import type { Box } from "./surfaces";

export interface PlayingWindow extends Box {
  /** Its app's process id, where that is known. */
  readonly app?: number;
}

/** Without a window it comes from up there, as far down from the top as this part of the screen. */
const UP_THERE = 0.35;

const isOn = (area: Box, { x, y, width, height }: Box): boolean => x < area.x + area.width && x + width > area.x && y < area.y + area.height && y + height > area.y;

/** `windows`: front to back. `side`: -1 is left, 1 is right. The place is counted from the corner of `area`. */
export function soundPlace(area: Box, windows: readonly PlayingWindow[], players: readonly number[], side: number): { readonly x: number; readonly y: number } {
  const from = windows.find((window) => window.app !== undefined && players.includes(window.app) && isOn(area, window));
  const box = from ?? { ...area, height: area.height * UP_THERE * 2 };
  const [x, y] = [box.x + (box.width * (1 + side)) / 2 - area.x, box.y + box.height / 2 - area.y];
  return { x: Math.min(Math.max(x, 0), area.width), y: Math.min(Math.max(y, 0), area.height) };
}
