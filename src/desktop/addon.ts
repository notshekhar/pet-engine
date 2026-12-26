/** For an app's build: what the pet sees and hears of the computer. `openDesktop` and `openEars` load what comes of it. */
import { join } from "node:path";

/** A native source to compile to `<name>.node`: `<name>.mm` on a Mac and `<name>.cpp` on Windows, or `<name>.zig` on both. */
export interface NodeAddon {
  readonly name: string;
  readonly language: "c++" | "zig";
  /** The folder its sources are in. */
  readonly folder: string;
  /** What it uses of macOS. */
  readonly frameworks: readonly string[];
  /** What it uses of Windows. */
  readonly libraries: readonly string[];
}

const NATIVE = join(import.meta.dir, "..", "..", "native");

export const DESKTOP_ADDON: NodeAddon = { name: "desktop", language: "c++", folder: NATIVE, frameworks: ["Cocoa"], libraries: ["user32", "dwmapi"] };

export const EARS_ADDON: NodeAddon = { name: "ears", language: "zig", folder: join(NATIVE, "ears"), frameworks: ["Foundation", "CoreAudio"], libraries: ["ole32"] };

/** What the system running this build can compile. */
export const petAddons = (): readonly NodeAddon[] => (process.platform === "darwin" || process.platform === "win32" ? [DESKTOP_ADDON, EARS_ADDON] : []);

/** For a Mac app's Info.plist: what macOS says when it asks whether the pets may hear. */
export const HEARING_INFO = { NSAudioCaptureUsageDescription: "Your pets hear what your Mac plays, and react to it: they dance, look up, or hide. Nothing is recorded or sent anywhere." };
