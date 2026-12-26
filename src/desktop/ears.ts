/** What the computer plays, as native/ears/ears.zig hears it. Never the microphone. */
import { loadAddon } from "./loadAddon";

import type { Labels } from "../hearing/labels";

export type OnHeard = (...heard: [what: "moment", value: readonly [loud: number, side: number, low: number, bands: readonly number[]]] | [what: "labels", value: Labels] | [what: "failed", value: undefined]) => void;

export interface Ears {
  canHear(): boolean;
  /** The apps that play something, by process id. For this nobody has to be asked. */
  players(): readonly number[];
  /**
   * The first time macOS asks the person, and Windows never does. It does not wait for the answer. False when it cannot be
   * done; "failed" is heard when that turns out later.
   */
  listen(onHeard: OnHeard): boolean;
  unlisten(): void;
}

const DEAF: Ears = { canHear: () => false, players: () => [], listen: () => false, unlisten: () => {} };

/** `addonPath` is where the app's build put the compiled addon (addon.ts). */
export function openEars(addonPath: string): Ears {
  if (process.platform !== "darwin" && process.platform !== "win32") return DEAF;
  try {
    return loadAddon<Ears>(addonPath);
  } catch (error) {
    console.error(`[pet] cannot hear: ${String(error)}`);
    return DEAF;
  }
}
